import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  ZoomControl,
  ScaleControl,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import {
  Route,
  Truck,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Fuel,
  Clock,
  ThermometerSnowflake,
  Maximize2,
  ArrowUpRight,
  MapPin,
  Info,
} from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Input,
  Select,
  StatusBadge,
} from './ui'
import { useLanguage } from '../i18n/LanguageContext'
import { useTheme } from '../theme/ThemeContext'

// Simulated corridor coordinates matching existing backend/frontend Nashik -> Pune route
const ORIGIN = {
  label: 'Nashik',
  region: 'Nashik Origin Hub, Maharashtra',
  coords: [19.9975, 73.7898],
}

const DESTINATION = {
  label: 'Pune',
  region: 'Pune Distribution Hub, Maharashtra',
  coords: [18.5204, 73.8567],
}

const ROUTE_PATH = [
  ORIGIN.coords,
  [19.8456, 74.0001],
  [19.38, 73.96],
  [19.05, 73.92],
  DESTINATION.coords,
]

function createRoutePin(letter, variant) {
  return new L.DivIcon({
    className: 'ks-map-pin',
    html: `<div class="fl-route-pin fl-route-pin--${variant}"><span>${letter}</span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -26],
  })
}

const originPinIcon = createRoutePin('O', 'origin')
const destinationPinIcon = createRoutePin('D', 'dest')

function FitRouteBounds({ positions, trigger }) {
  const map = useMap()
  useEffect(() => {
    if (!positions?.length) return
    map.fitBounds(positions, { padding: [46, 46], maxZoom: 11 })
  }, [positions, trigger, map])
  return null
}

function getScoreTone(score) {
  if (score >= 80) return 'primary'
  if (score >= 65) return 'secondary'
  return 'warning'
}

export function RouteIntelligenceView({ api, setPage }) {
  const { t, tNav, tStatus } = useLanguage()
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const [batches, setBatches] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [drivers, setDrivers] = useState([])

  const [batchId, setBatchId] = useState('AG-DEMO-001')
  const [destination, setDestination] = useState('Pune, Maharashtra')
  const [distance, setDistance] = useState(248)
  const [highway, setHighway] = useState(198)
  const [narrow, setNarrow] = useState(32)
  const [unpaved, setUnpaved] = useState(18)

  const [result, setResult] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [assigningId, setAssigningId] = useState(null)
  const [assigned, setAssigned] = useState(null)
  const [error, setError] = useState('')
  const [fitTrigger, setFitTrigger] = useState(0)

  const loadReferenceData = useCallback(async () => {
    const [batchRes, vehRes, drvRes] = await Promise.allSettled([
      api('/batches'),
      api('/vehicles'),
      api('/drivers'),
    ])

    if (batchRes.status === 'fulfilled' && Array.isArray(batchRes.value)) {
      setBatches(batchRes.value)
      if (batchRes.value.length > 0) {
        setBatchId((prev) =>
          batchRes.value.some((b) => b.batch_id === prev) ? prev : batchRes.value[0].batch_id
        )
      }
    }
    if (vehRes.status === 'fulfilled' && Array.isArray(vehRes.value)) {
      setVehicles(vehRes.value)
    }
    if (drvRes.status === 'fulfilled' && Array.isArray(drvRes.value)) {
      setDrivers(drvRes.value)
    }
  }, [api])

  useEffect(() => {
    loadReferenceData()
  }, [loadReferenceData])

  const selectedBatch = useMemo(
    () => batches.find((b) => b.batch_id === batchId) || null,
    [batches, batchId]
  )

  const vehicleById = useMemo(() => {
    const map = {}
    vehicles.forEach((v) => {
      map[v.id] = v
    })
    return map
  }, [vehicles])

  const driverByVehicleId = useMemo(() => {
    const map = {}
    drivers.forEach((d) => {
      if (d.vehicle_id) map[d.vehicle_id] = d
    })
    return map
  }, [drivers])

  const roadNumbers = useMemo(() => {
    const total = Math.max(0, Number(distance) || 0)
    const hw = Math.max(0, Number(highway) || 0)
    const nr = Math.max(0, Number(narrow) || 0)
    const up = Math.max(0, Number(unpaved) || 0)
    const sum = hw + nr + up
    const denom = Math.max(total, sum, 1)
    return {
      total,
      hw,
      nr,
      up,
      sum,
      mismatch: total > 0 && Math.abs(sum - total) > 0.5,
      hwPct: Math.round((hw / denom) * 100),
      nrPct: Math.round((nr / denom) * 100),
      upPct: Math.round((up / denom) * 100),
    }
  }, [distance, highway, narrow, unpaved])

  async function handleAnalyse(e) {
    e?.preventDefault()
    setError('')
    setAssigned(null)

    if (!batchId.trim()) {
      setError('Select or enter a produce batch ID before analysing the route.')
      return
    }
    if (!destination.trim()) {
      setError('Destination is required.')
      return
    }
    if (Number(distance) <= 0) {
      setError('Total distance must be greater than 0 km.')
      return
    }

    setAnalyzing(true)
    try {
      const data = await api('/routes/recommend', {
        method: 'POST',
        body: JSON.stringify({
          batch_id: batchId.trim(),
          destination: destination.trim(),
          distance_km: Number(distance),
          narrow_roads_km: Number(narrow) || 0,
          unpaved_roads_km: Number(unpaved) || 0,
          highway_km: Number(highway) || 0,
        }),
      })
      setResult(data)
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/routes/recommend. Confirm the FastAPI backend is running.'
          : err?.message || 'Route analysis failed.'
      )
    } finally {
      setAnalyzing(false)
    }
  }

  async function handleAssignVehicle(recommendation) {
    setError('')
    setAssigningId(recommendation.vehicle_id)
    try {
      const matchedDriver = driverByVehicleId[recommendation.vehicle_id]
      const driverId = matchedDriver?.id || 1
      const dest = destination.trim() || 'Pune, Maharashtra'
      const created = await api(
        `/shipments/create?batch_id=${encodeURIComponent(batchId)}&vehicle_id=${
          recommendation.vehicle_id
        }&driver_id=${driverId}&destination=${encodeURIComponent(dest)}`,
        { method: 'POST' }
      )
      setAssigned({
        shipment_id: created.shipment_id,
        status: created.status,
        vehicle_type: recommendation.vehicle_type,
        registration: recommendation.registration,
        destination: dest,
      })
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/shipments/create. Confirm the FastAPI backend is running.'
          : err?.message || 'Could not assign vehicle.'
      )
    } finally {
      setAssigningId(null)
    }
  }

  const recommendations = useMemo(
    () =>
      (result?.recommendations || []).map((rec) => {
        const spec = vehicleById[rec.vehicle_id] || null
        const driver = driverByVehicleId[rec.vehicle_id] || null
        // Mirror exact backend travel_score formula from travel_hours for breakdown visibility
        const travelSuitability = Math.max(20, Math.round(100 - Number(rec.travel_hours || 0) * 4))
        return {
          ...rec,
          spec,
          driver,
          travelSuitability,
        }
      }),
    [result, vehicleById, driverByVehicleId]
  )

  // Real ineligible/restricted fleet assets derived using backend's exact rule:
  // `if not vehicle.available or quantity > vehicle.capacity_kg: continue`
  const ineligibleVehicles = useMemo(() => {
    if (!result) return []
    const quantity = Number(result.quantity_kg) || 0
    return vehicles
      .filter((v) => !v.available || quantity > v.capacity_kg)
      .map((v) => {
        const reasons = []
        if (!v.available) reasons.push('Currently marked unavailable in fleet catalogue')
        if (quantity > v.capacity_kg) {
          reasons.push(
            `Load (${quantity.toLocaleString()} kg) exceeds capacity (${Number(
              v.capacity_kg
            ).toLocaleString()} kg)`
          )
        }
        return { ...v, reasons }
      })
  }, [result, vehicles])

  const topRec = recommendations[0] || null
  const alternativeRecs = recommendations.slice(1)

  const summaryQuantity = result?.quantity_kg ?? selectedBatch?.quantity_kg ?? null
  const summaryTravelHours = topRec?.travel_hours ?? null

  return (
    <div className="fl-root">
      {/* Page Header */}
      <div className="page-heading fl-header">
        <div>
          <div className="fl-header-meta">
            <span className="ks-eyebrow">{t('rt.eyebrow')}</span>
            <StatusBadge tone="warning">Simulated Route · Manual Road Data</StatusBadge>
          </div>
          <h1>{t('rt.title')}</h1>
          <p>{t('rt.subtitle')}</p>
        </div>
        {setPage && (
          <Button variant="secondary" onClick={() => setPage('Vehicle Catalogue')}>
            <Truck size={15} aria-hidden="true" /> {tNav('Vehicle Catalogue')}
            <ArrowUpRight size={14} aria-hidden="true" />
          </Button>
        )}
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {assigned && (
        <div className="fl-assigned-banner" role="status">
          <div className="fl-assigned-main">
            <CheckCircle2 size={18} aria-hidden="true" />
            <div>
              <b>
                Shipment <span className="ks-mono">{assigned.shipment_id}</span> created (
                {assigned.status})
              </b>
              <p>
                Assigned to <strong>{assigned.vehicle_type}</strong> (
                <span className="ks-mono">{assigned.registration}</span>) · Destination:{' '}
                {assigned.destination}
              </p>
            </div>
          </div>
          {setPage && (
            <Button variant="primary" size="sm" onClick={() => setPage('Shipments')}>
              Track shipment <ArrowUpRight size={14} aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {/* Route Planner + Map Workspace */}
      <div className="fl-workspace">
        {/* Left: Planner Form */}
        <Card as="form" padded className="fl-planner-card" onSubmit={handleAnalyse}>
          <CardHeader
            title={t('rt.planner')}
            subtitle="Enter batch and manual road-surface distances"
            action={<StatusBadge tone="secondary">{t('common.synthetic')}</StatusBadge>}
          />

          <div className="fl-planner-fields">
            {batches.length > 0 ? (
              <Select
                label={t('rt.batch')}
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
              >
                {batches.map((b) => (
                  <option key={b.batch_id} value={b.batch_id}>
                    {b.batch_id} · {b.vegetable} ({Number(b.quantity_kg).toLocaleString()} kg)
                  </option>
                ))}
              </Select>
            ) : (
              <Input
                label={t('rt.batch')}
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                placeholder="AG-DEMO-001"
                required
              />
            )}

            <Input
              label={t('rt.destination')}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Pune, Maharashtra"
              required
            />

            <Input
              label={t('rt.totalDist')}
              type="number"
              min="1"
              step="any"
              value={distance}
              onChange={(e) => setDistance(e.target.value)}
              required
            />

            <div className="fl-road-grid">
              <Input
                label={t('rt.highway')}
                type="number"
                min="0"
                step="any"
                value={highway}
                onChange={(e) => setHighway(e.target.value)}
              />
              <Input
                label={t('rt.narrow')}
                type="number"
                min="0"
                step="any"
                value={narrow}
                onChange={(e) => setNarrow(e.target.value)}
              />
              <Input
                label={t('rt.unpaved')}
                type="number"
                min="0"
                step="any"
                value={unpaved}
                onChange={(e) => setUnpaved(e.target.value)}
              />
            </div>

            {/* Road Mix Visualization */}
            <div className="fl-road-mix">
              <div className="fl-road-mix-head">
                <span>Manual road mix</span>
                <span>{roadNumbers.sum} / {roadNumbers.total} km</span>
              </div>
              <div className="fl-road-bar" aria-hidden="true">
                <span className="seg-hw" style={{ width: `${roadNumbers.hwPct}%` }} />
                <span className="seg-nr" style={{ width: `${roadNumbers.nrPct}%` }} />
                <span className="seg-up" style={{ width: `${roadNumbers.upPct}%` }} />
              </div>
              <div className="fl-road-legend">
                <span>
                  <i className="seg-hw" /> Highway {roadNumbers.hwPct}%
                </span>
                <span>
                  <i className="seg-nr" /> Narrow {roadNumbers.nrPct}%
                </span>
                <span>
                  <i className="seg-up" /> Unpaved {roadNumbers.upPct}%
                </span>
              </div>
              {roadNumbers.mismatch && (
                <div className="fl-road-warning">
                  <AlertTriangle size={12} aria-hidden="true" />
                  <span>
                    Segment sum ({roadNumbers.sum} km) differs from total distance (
                    {roadNumbers.total} km).
                  </span>
                </div>
              )}
            </div>

            {/* Route Summary Box */}
            <div className="fl-route-summary">
              <div className="fl-route-summary-head">
                <b>{t('rt.summary')}</b>
                <span>Simulated profile</span>
              </div>
              <div className="fl-summary-kv">
                <span>Load volume</span>
                <b>{summaryQuantity ? `${Number(summaryQuantity).toLocaleString()} kg` : '—'}</b>
              </div>
              <div className="fl-summary-kv">
                <span>Estimated travel time</span>
                <b>{summaryTravelHours ? `${summaryTravelHours} hours` : 'Run analysis'}</b>
              </div>
              <div className="fl-summary-kv">
                <span>Origin coords</span>
                <b className="ks-mono">19.997500, 73.789800</b>
              </div>
              <div className="fl-summary-kv">
                <span>Destination coords</span>
                <b className="ks-mono">18.520400, 73.856700</b>
              </div>
            </div>
          </div>

          <Button variant="primary" size="lg" block type="submit" loading={analyzing}>
            {!analyzing && <Route size={16} aria-hidden="true" />}
            {analyzing ? 'Analysing route…' : t('rt.analyse')}
          </Button>
        </Card>

        {/* Right: Flagship Leaflet Map */}
        <Card className="fl-map-card">
          <div className="fl-map-toolbar">
            <div>
              <div className="fl-map-title-row">
                <b>
                  {ORIGIN.label} → {destination.split(',')[0] || DESTINATION.label}
                </b>
                <StatusBadge tone="warning">Synthetic Route</StatusBadge>
              </div>
              <small>OpenStreetMap · Leaflet · Simulated corridor polyline</small>
            </div>
            <div className="fl-map-badges">
              <span className="fl-coord-badge origin">
                O: {ORIGIN.coords[0].toFixed(6)}, {ORIGIN.coords[1].toFixed(6)}
              </span>
              <span className="fl-coord-badge dest">
                D: {DESTINATION.coords[0].toFixed(6)}, {DESTINATION.coords[1].toFixed(6)}
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setFitTrigger((c) => c + 1)}
              >
                <Maximize2 size={13} aria-hidden="true" /> Fit route
              </Button>
            </div>
          </div>

          <div className="fl-map-body">
            <MapContainer
              center={[19.25, 73.86]}
              zoom={8}
              style={{ height: '100%', width: '100%', minHeight: 460 }}
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <ZoomControl position="topright" />
              <ScaleControl position="bottomleft" />
              <FitRouteBounds positions={ROUTE_PATH} trigger={fitTrigger} />

              {/* Subtle casing + main route polyline */}
              <Polyline
                positions={ROUTE_PATH}
                pathOptions={{ color: isLight ? '#FFFFFF' : '#0F261A', weight: 8, opacity: 0.72 }}
              />
              <Polyline
                positions={ROUTE_PATH}
                pathOptions={{
                  color: isLight ? '#1F5D45' : '#B5DF4F',
                  weight: 4.5,
                  opacity: 0.95,
                  dashArray: '10 6',
                }}
              />

              <Marker position={ORIGIN.coords} icon={originPinIcon}>
                <Popup>
                  <div className="mod-popup">
                    <div className="mod-popup-head">
                      <b>Origin · {ORIGIN.label}</b>
                      <span>{ORIGIN.region}</span>
                    </div>
                    <div className="mod-popup-metrics">
                      <span>
                        Batch <b>{batchId}</b>
                      </span>
                      <span>
                        Distance <b>{roadNumbers.total} km</b>
                      </span>
                    </div>
                    <div className="popup-coordinates">
                      <span>Latitude: {ORIGIN.coords[0].toFixed(6)}</span>
                      <span>Longitude: {ORIGIN.coords[1].toFixed(6)}</span>
                    </div>
                  </div>
                </Popup>
              </Marker>

              <Marker position={DESTINATION.coords} icon={destinationPinIcon}>
                <Popup>
                  <div className="mod-popup">
                    <div className="mod-popup-head">
                      <b>Destination · {destination}</b>
                      <span>Simulated receiving hub</span>
                    </div>
                    <div className="mod-popup-metrics">
                      <span>
                        Est. travel <b>{summaryTravelHours ? `${summaryTravelHours} h` : '—'}</b>
                      </span>
                      <span>
                        Mode <b>Synthetic route</b>
                      </span>
                    </div>
                    <div className="popup-coordinates">
                      <span>Latitude: {DESTINATION.coords[0].toFixed(6)}</span>
                      <span>Longitude: {DESTINATION.coords[1].toFixed(6)}</span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            </MapContainer>
          </div>

          <div className="fl-map-footer">
            <span>
              <MapPin size={13} aria-hidden="true" />
              Simulated route geometry between Nashik and Pune hubs. Actual road routing, live
              traffic, and vehicle width/weight restrictions are not connected.
            </span>
          </div>
        </Card>
      </div>

      {/* Recommendations Section */}
      <section className="fl-results-section" aria-label="Vehicle recommendations">
        <div className="fl-section-head">
          <div>
            <h2>{t('rt.resultsTitle')}</h2>
            <p>
              {result
                ? `Scored for batch ${result.batch_id} (${Number(
                    result.quantity_kg
                  ).toLocaleString()} kg) → ${result.destination}`
                : 'Weighted scoring across road compatibility, capacity fit, travel time, preservation, fuel efficiency, and availability'}
            </p>
          </div>
          {result && (
            <div className="fl-results-meta">
              <StatusBadge tone="primary">{recommendations.length} eligible shown</StatusBadge>
              <StatusBadge tone="danger">{ineligibleVehicles.length} restricted</StatusBadge>
              <StatusBadge tone="warning">Synthetic route</StatusBadge>
            </div>
          )}
        </div>

        {!result ? (
          <Card>
            <EmptyState
              icon={Route}
              title="Ready to analyse route suitability"
              description="Configure batch, distance, and manual road conditions on the left, then click Analyse route to score the fleet via /api/routes/recommend."
              action={
                <Button variant="primary" size="sm" onClick={handleAnalyse} loading={analyzing}>
                  Run analysis with current inputs
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="fl-tier-stack">
            {/* Tier 1: Top Recommended Vehicle */}
            {topRec ? (
              <Card className="fl-rec-top">
                <div className="fl-rec-top-banner">
                  <div className="fl-rec-top-title">
                    <span className="fl-rank-badge top">#1</span>
                    <div>
                      <div className="fl-rec-badge-row">
                        <StatusBadge tone="secondary">{t('rt.topRec')}</StatusBadge>
                        {topRec.spec?.available !== false ? (
                          <StatusBadge tone="success" dot>
                            {tStatus('Available')}
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="danger" dot>
                            {tStatus('Unavailable')}
                          </StatusBadge>
                        )}
                        {topRec.spec?.refrigerated && (
                          <StatusBadge tone="primary">
                            <ThermometerSnowflake size={11} aria-hidden="true" /> Refrigerated
                          </StatusBadge>
                        )}
                      </div>
                      <h3>{topRec.vehicle_type}</h3>
                      <p className="fl-rec-reg">
                        <span className="ks-mono">{topRec.registration}</span> ·{' '}
                        {topRec.spec?.capacity_kg
                          ? `${Number(topRec.spec.capacity_kg).toLocaleString()} kg capacity`
                          : 'Eligible capacity'}
                        {topRec.driver ? ` · Driver: ${topRec.driver.name}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="fl-score-ring fl-score-ring--lg">
                    <strong>{topRec.score}</strong>
                    <small>/ 100</small>
                  </div>
                </div>

                <div className="fl-rec-body">
                  <div className="fl-factor-grid">
                    <div className="fl-factor">
                      <span>Road compatibility</span>
                      <strong>{topRec.road_compatibility}</strong>
                      <div className="fl-factor-bar">
                        <span style={{ width: `${Math.min(100, topRec.road_compatibility)}%` }} />
                      </div>
                    </div>
                    <div className="fl-factor">
                      <span>Capacity compatibility</span>
                      <strong>{topRec.capacity_compatibility}</strong>
                      <div className="fl-factor-bar">
                        <span
                          style={{ width: `${Math.min(100, topRec.capacity_compatibility)}%` }}
                        />
                      </div>
                    </div>
                    <div className="fl-factor">
                      <span>Travel-time suitability</span>
                      <strong>
                        {topRec.travelSuitability} <small>({topRec.travel_hours} h)</small>
                      </strong>
                      <div className="fl-factor-bar">
                        <span style={{ width: `${Math.min(100, topRec.travelSuitability)}%` }} />
                      </div>
                    </div>
                    <div className="fl-factor">
                      <span>Preservation suitability</span>
                      <strong>{topRec.preservation}</strong>
                      <div className="fl-factor-bar">
                        <span style={{ width: `${Math.min(100, topRec.preservation)}%` }} />
                      </div>
                    </div>
                    <div className="fl-factor">
                      <span>Fuel efficiency</span>
                      <strong>
                        {topRec.spec?.fuel_efficiency
                          ? `${topRec.spec.fuel_efficiency} km/L`
                          : '—'}
                      </strong>
                      <small className="fl-factor-note">From fleet spec</small>
                    </div>
                    <div className="fl-factor">
                      <span>Availability</span>
                      <strong>
                        {topRec.spec?.available === false ? 'Unavailable' : 'Available'}
                      </strong>
                      <small className="fl-factor-note">Fleet status</small>
                    </div>
                  </div>

                  <div className="fl-rec-notes">
                    <div className="fl-rec-note">
                      <Info size={14} aria-hidden="true" />
                      <div>
                        <b>Recommendation reason</b>
                        <p>{topRec.reason}</p>
                      </div>
                    </div>
                    <div className="fl-rec-note limit">
                      <AlertTriangle size={14} aria-hidden="true" />
                      <div>
                        <b>Possible route limitations</b>
                        <p>{topRec.limitations}</p>
                      </div>
                    </div>
                  </div>

                  <div className="fl-rec-top-actions">
                    <span className="fl-assign-hint">
                      Creates a tracked shipment in <code>/api/shipments/create</code>
                    </span>
                    <Button
                      variant="primary"
                      size="lg"
                      loading={assigningId === topRec.vehicle_id}
                      onClick={() => handleAssignVehicle(topRec)}
                    >
                      <Truck size={16} aria-hidden="true" />
                      {assigningId === topRec.vehicle_id ? 'Assigning…' : t('rt.assignTop')}
                    </Button>
                  </div>
                </div>
              </Card>
            ) : (
              <Card>
                <EmptyState
                  icon={ShieldAlert}
                  title="No eligible vehicles found"
                  description="All vehicles in the catalogue are either unavailable or below the required batch capacity."
                />
              </Card>
            )}

            {/* Tier 2: Alternative Eligible Vehicles */}
            {alternativeRecs.length > 0 && (
              <div className="fl-tier-block">
                <h3 className="fl-tier-label">{t('rt.alternatives')}</h3>
                <div className="fl-alt-grid">
                  {alternativeRecs.map((rec, idx) => (
                    <Card padded key={rec.vehicle_id} className="fl-rec-alt">
                      <div className="fl-rec-alt-head">
                        <div className="fl-rec-alt-title">
                          <span className="fl-rank-badge">#{idx + 2}</span>
                          <div>
                            <b>{rec.vehicle_type}</b>
                            <span className="fl-rec-reg">
                              <span className="ks-mono">{rec.registration}</span> ·{' '}
                              <Clock size={11} aria-hidden="true" /> {rec.travel_hours} h
                            </span>
                          </div>
                        </div>
                        <div className={`fl-score-pill tone-${getScoreTone(rec.score)}`}>
                          <strong>{rec.score}</strong>
                          <span>/100</span>
                        </div>
                      </div>

                      <div className="fl-alt-metrics">
                        <span>
                          Road <b>{rec.road_compatibility}</b>
                        </span>
                        <span>
                          Capacity <b>{rec.capacity_compatibility}</b>
                        </span>
                        <span>
                          Travel <b>{rec.travelSuitability}</b>
                        </span>
                        <span>
                          Preservation <b>{rec.preservation}</b>
                        </span>
                        <span>
                          <Fuel size={11} aria-hidden="true" /> Fuel{' '}
                          <b>
                            {rec.spec?.fuel_efficiency
                              ? `${rec.spec.fuel_efficiency} km/L`
                              : '—'}
                          </b>
                        </span>
                        <span>
                          Status{' '}
                          <b>{rec.spec?.available === false ? 'Unavailable' : 'Available'}</b>
                        </span>
                      </div>

                      <div className="fl-alt-copy">
                        <p>
                          <b>Reason:</b> {rec.reason}
                        </p>
                        <p className="limit">
                          <b>Limitations:</b> {rec.limitations}
                        </p>
                      </div>

                      <div className="fl-alt-footer">
                        <span className="fl-alt-driver">
                          {rec.driver ? `Driver: ${rec.driver.name}` : 'Driver assigned at dispatch'}
                        </span>
                        <Button
                          variant="secondary"
                          size="sm"
                          loading={assigningId === rec.vehicle_id}
                          onClick={() => handleAssignVehicle(rec)}
                        >
                          {t('rt.assignVehicle')}
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Tier 3: Ineligible / Restricted Vehicles */}
            {ineligibleVehicles.length > 0 && (
              <div className="fl-tier-block">
                <h3 className="fl-tier-label fl-tier-label--danger">
                  <ShieldAlert size={15} aria-hidden="true" />
                  {t('rt.ineligible')} ({ineligibleVehicles.length})
                </h3>
                <div className="fl-ineligible-grid">
                  {ineligibleVehicles.map((v) => (
                    <div key={v.id} className="fl-ineligible-card">
                      <div className="fl-ineligible-top">
                        <div>
                          <b>{v.vehicle_type}</b>
                          <span className="ks-mono">{v.registration}</span>
                        </div>
                        <StatusBadge tone="danger">Restricted</StatusBadge>
                      </div>
                      <ul className="fl-ineligible-reasons">
                        {v.reasons.map((reason) => (
                          <li key={reason}>{reason}</li>
                        ))}
                      </ul>
                      <div className="fl-ineligible-meta">
                        <span>Capacity: {Number(v.capacity_kg).toLocaleString()} kg</span>
                        <span>Fuel: {v.fuel_efficiency} km/L</span>
                        <span>{v.available ? 'Available' : 'Unavailable'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
