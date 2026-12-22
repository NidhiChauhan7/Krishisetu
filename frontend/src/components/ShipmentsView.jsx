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
  Truck,
  Plus,
  RefreshCw,
  MapPin,
  Clock,
  CheckCircle2,
  Route,
  Maximize2,
  ArrowRight,
  Radio,
  FilterX,
  PackageSearch,
} from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  DataTable,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  SkeletonRows,
  StatusBadge,
} from './ui'
import { useLanguage } from '../i18n/LanguageContext'
import { useTheme } from '../theme/ThemeContext'

const CORRIDOR_ORIGIN = { name: 'Nashik', coords: [19.9975, 73.7898] }
const CORRIDOR_DEST = { name: 'Pune', coords: [18.5204, 73.8567] }

const CORRIDOR_WAYPOINTS = [
  CORRIDOR_ORIGIN.coords,
  [19.8456, 74.0001],
  [19.38, 73.96],
  [19.05, 73.92],
  CORRIDOR_DEST.coords,
]

const STATUS_OPTIONS = [
  'All',
  'Assigned',
  'Ready for Dispatch',
  'In Transit',
  'Delayed',
  'Delivered',
]

const TIMELINE_STEPS = [
  { key: 'Assigned', label: 'Assigned', targetProgress: 0 },
  { key: 'Ready for Dispatch', label: 'Ready', targetProgress: 10 },
  { key: 'In Transit', label: 'In transit', targetProgress: 35 },
  { key: 'Delivered', label: 'Delivered', targetProgress: 100 },
]

function getStatusTone(status) {
  switch (status) {
    case 'Assigned':
      return 'neutral'
    case 'Ready for Dispatch':
      return 'secondary'
    case 'In Transit':
      return 'primary'
    case 'Delayed':
      return 'danger'
    case 'Delivered':
      return 'success'
    default:
      return 'neutral'
  }
}

function getNextTransition(status) {
  if (status === 'Assigned') return { status: 'Ready for Dispatch', progress: 10 }
  if (status === 'Ready for Dispatch') return { status: 'In Transit', progress: 35 }
  if (status === 'In Transit') return { status: 'Delivered', progress: 100 }
  if (status === 'Delayed') return { status: 'In Transit', progress: 50 }
  return { status: 'Assigned', progress: 0 }
}

function getTimelineIndex(status) {
  if (status === 'Delivered') return 3
  if (status === 'In Transit' || status === 'Delayed') return 2
  if (status === 'Ready for Dispatch') return 1
  return 0
}

function interpolateAlongPath(waypoints, progressPct) {
  const pct = Math.max(0, Math.min(100, Number(progressPct) || 0))
  const totalSegments = waypoints.length - 1
  if (totalSegments <= 0) {
    return { position: waypoints[0], completedPath: [waypoints[0]], remainingPath: waypoints }
  }
  if (pct <= 0) {
    return {
      position: waypoints[0],
      completedPath: [waypoints[0]],
      remainingPath: waypoints,
    }
  }
  if (pct >= 100) {
    return {
      position: waypoints[totalSegments],
      completedPath: waypoints,
      remainingPath: [waypoints[totalSegments]],
    }
  }
  const scaled = (pct / 100) * totalSegments
  const idx = Math.floor(scaled)
  const localT = scaled - idx
  const start = waypoints[idx]
  const end = waypoints[idx + 1]
  const position = [
    start[0] + (end[0] - start[0]) * localT,
    start[1] + (end[1] - start[1]) * localT,
  ]
  const completedPath = [...waypoints.slice(0, idx + 1), position]
  const remainingPath = [position, ...waypoints.slice(idx + 1)]
  return { position, completedPath, remainingPath }
}

function createPinIcon(label, modifier) {
  return new L.DivIcon({
    className: 'ks-map-pin',
    html: `<div class="sh-pin sh-pin--${modifier}"><span>${label}</span></div>`,
    iconSize: modifier === 'vehicle' ? [30, 30] : [26, 26],
    iconAnchor: modifier === 'vehicle' ? [15, 15] : [13, 26],
    popupAnchor: [0, modifier === 'vehicle' ? -14 : -24],
  })
}

const originIcon = createPinIcon('O', 'origin')
const destIcon = createPinIcon('D', 'dest')
const vehicleIcon = createPinIcon('V', 'vehicle')

function FitTrackingBounds({ positions, trigger }) {
  const map = useMap()
  useEffect(() => {
    if (!positions?.length) return
    map.fitBounds(positions, { padding: [46, 46], maxZoom: 11 })
  }, [positions, trigger, map])
  return null
}

export function ShipmentsView({ api, setPage, onDataChange }) {
  const { t, tStatus } = useLanguage()
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const [shipments, setShipments] = useState([])
  const [batches, setBatches] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [drivers, setDrivers] = useState([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [advancingId, setAdvancingId] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedId, setSelectedId] = useState(null)
  const [fitTrigger, setFitTrigger] = useState(0)

  const [createOpen, setCreateOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  const loadShipments = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api('/shipments')
      const list = Array.isArray(data) ? data : []
      setShipments(list)
      setSelectedId((prev) =>
        prev && list.some((s) => s.shipment_id === prev)
          ? prev
          : list[0]?.shipment_id ?? null
      )
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/shipments. Confirm the FastAPI backend is running.'
          : err?.message || 'Failed to load shipments.'
      )
    } finally {
      setLoading(false)
    }
  }, [api])

  const loadDispatchLookups = useCallback(async () => {
    const [batchRes, vehRes, drvRes] = await Promise.allSettled([
      api('/batches'),
      api('/vehicles'),
      api('/drivers'),
    ])
    if (batchRes.status === 'fulfilled' && Array.isArray(batchRes.value)) {
      setBatches(batchRes.value)
    }
    if (vehRes.status === 'fulfilled' && Array.isArray(vehRes.value)) {
      setVehicles(vehRes.value)
    }
    if (drvRes.status === 'fulfilled' && Array.isArray(drvRes.value)) {
      setDrivers(drvRes.value)
    }
  }, [api])

  useEffect(() => {
    loadShipments()
    loadDispatchLookups()
  }, [loadShipments, loadDispatchLookups])

  const vehicleById = useMemo(() => {
    const map = {}
    vehicles.forEach((v) => {
      map[v.id] = v
    })
    return map
  }, [vehicles])

  const driverById = useMemo(() => {
    const map = {}
    drivers.forEach((d) => {
      map[d.id] = d
    })
    return map
  }, [drivers])

  async function handleAdvance(row) {
    setError('')
    setMessage('')
    setAdvancingId(row.shipment_id)
    const next = getNextTransition(row.status)
    try {
      const updated = await api(
        `/shipments/${encodeURIComponent(row.shipment_id)}/status?status=${encodeURIComponent(
          next.status
        )}&progress=${next.progress}`,
        { method: 'PATCH' }
      )
      setMessage(
        `Shipment ${updated.shipment_id} moved to ${updated.status} (${updated.progress}%). Dashboard metrics refreshed.`
      )
      setSelectedId(updated.shipment_id)
      await loadShipments()
      onDataChange?.()
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to update shipment status. Confirm the FastAPI backend is running.'
          : err?.message || 'Status update failed.'
      )
    } finally {
      setAdvancingId('')
    }
  }

  async function handleCreateShipment(e) {
    e.preventDefault()
    setCreateError('')
    const form = new FormData(e.target)
    const batchId = String(form.get('batch_id') || '').trim()
    const vehicleId = String(form.get('vehicle_id') || '').trim()
    const driverId = String(form.get('driver_id') || '').trim()
    const destination = String(form.get('destination') || '').trim()

    if (!batchId || !vehicleId || !driverId || !destination) {
      setCreateError('Select a batch, vehicle, driver, and enter a destination.')
      return
    }

    setCreating(true)
    try {
      const created = await api(
        `/shipments/create?batch_id=${encodeURIComponent(batchId)}&vehicle_id=${encodeURIComponent(
          vehicleId
        )}&driver_id=${encodeURIComponent(driverId)}&destination=${encodeURIComponent(
          destination
        )}`,
        { method: 'POST' }
      )
      setCreateOpen(false)
      setMessage(
        `Shipment ${created.shipment_id} created (${created.status}). Dashboard metrics refreshed.`
      )
      setSelectedId(created.shipment_id)
      await loadShipments()
      onDataChange?.()
    } catch (err) {
      setCreateError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/shipments/create. Confirm the FastAPI backend is running.'
          : err?.message || 'Could not create shipment.'
      )
    } finally {
      setCreating(false)
    }
  }

  const counts = useMemo(() => {
    const c = { total: shipments.length, prep: 0, transit: 0, delayed: 0, delivered: 0 }
    shipments.forEach((s) => {
      if (s.status === 'Assigned' || s.status === 'Ready for Dispatch') c.prep += 1
      else if (s.status === 'In Transit') c.transit += 1
      else if (s.status === 'Delayed') c.delayed += 1
      else if (s.status === 'Delivered') c.delivered += 1
    })
    return c
  }, [shipments])

  const filteredShipments = useMemo(() => {
    const q = search.trim().toLowerCase()
    return shipments.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false
      if (q) {
        const hit = [s.shipment_id, s.batch_id, s.origin, s.destination, s.status]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(q))
        if (!hit) return false
      }
      return true
    })
  }, [shipments, search, statusFilter])

  const selected = useMemo(
    () => shipments.find((s) => s.shipment_id === selectedId) || null,
    [shipments, selectedId]
  )

  const trackingProgress = selected ? Number(selected.progress) || 0 : 0
  const tracking = useMemo(
    () => interpolateAlongPath(CORRIDOR_WAYPOINTS, trackingProgress),
    [trackingProgress]
  )
  const timelineIdx = selected ? getTimelineIndex(selected.status) : -1
  const isSelectedDelayed = selected?.status === 'Delayed'

  const availableVehicles = vehicles.filter((v) => v.available)
  const hasFilters = Boolean(search.trim()) || statusFilter !== 'All'

  return (
    <div className="sh-root">
      {/* Page Header */}
      <div className="page-heading sh-header">
        <div>
          <div className="sh-header-meta">
            <span className="ks-eyebrow">{t('sh.eyebrow')}</span>
            <StatusBadge tone="warning">
              <Radio size={11} aria-hidden="true" /> Simulated GPS
            </StatusBadge>
          </div>
          <h1>{t('sh.title')}</h1>
          <p>{t('sh.subtitle')}</p>
        </div>

        <div className="sh-header-actions">
          <Button variant="secondary" onClick={loadShipments} loading={loading}>
            {!loading && <RefreshCw size={15} aria-hidden="true" />}
            {t('common.refresh')}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setCreateError('')
              setCreateOpen(true)
            }}
          >
            <Plus size={16} aria-hidden="true" /> {t('common.createShipment')}
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="sh-kpi-strip">
        <div className="mod-summary-tile">
          <span>
            <Truck size={14} aria-hidden="true" /> {t('sh.total')}
          </span>
          <strong>{counts.total}</strong>
          <small>Tracked dispatch records</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <Clock size={14} aria-hidden="true" /> {t('sh.prep')}
          </span>
          <strong>{counts.prep}</strong>
          <small>Pre-departure queue</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <MapPin size={14} aria-hidden="true" /> {t('sh.inTransit')}
          </span>
          <strong>{counts.transit}</strong>
          <small>Active on corridor</small>
        </div>
        <div className={`mod-summary-tile ${counts.delayed > 0 ? 'tone-danger' : ''}`}>
          <span>
            <Clock size={14} aria-hidden="true" /> {t('sh.delayed')}
          </span>
          <strong>{counts.delayed}</strong>
          <small>{counts.delayed > 0 ? 'Attention needed' : 'No delays'}</small>
        </div>
        <div className="mod-summary-tile tone-success">
          <span>
            <CheckCircle2 size={14} aria-hidden="true" /> {t('sh.delivered')}
          </span>
          <strong>{counts.delivered}</strong>
          <small>Completed deliveries</small>
        </div>
      </div>

      {message && <AlertBanner variant="success">{message}</AlertBanner>}
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {/* Tracking Map + Selected Shipment Timeline */}
      <Card className="sh-tracking-card">
        <div className="sh-tracking-toolbar">
          <div>
            <div className="sh-tracking-title-row">
              <b>
                {selected
                  ? `${selected.shipment_id} · ${selected.origin} → ${selected.destination}`
                  : `${CORRIDOR_ORIGIN.name} → ${CORRIDOR_DEST.name} corridor`}
              </b>
              <StatusBadge tone="warning">Simulated GPS</StatusBadge>
              {selected && (
                <StatusBadge tone={getStatusTone(selected.status)} dot>
                  {selected.status}
                </StatusBadge>
              )}
            </div>
            <small>
              OpenStreetMap · Leaflet · Vehicle position interpolated from stored progress %
            </small>
          </div>
          <div className="sh-coord-group">
            <span className="fl-coord-badge origin">
              O: {CORRIDOR_ORIGIN.coords[0].toFixed(6)}, {CORRIDOR_ORIGIN.coords[1].toFixed(6)}
            </span>
            <span className="fl-coord-badge dest">
              D: {CORRIDOR_DEST.coords[0].toFixed(6)}, {CORRIDOR_DEST.coords[1].toFixed(6)}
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

        <div className="sh-tracking-body">
          <div className="sh-map-wrap">
            <MapContainer
              center={[19.25, 73.86]}
              zoom={8}
              style={{ height: '100%', width: '100%', minHeight: 340 }}
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <ZoomControl position="topright" />
              <ScaleControl position="bottomleft" />
              <FitTrackingBounds positions={CORRIDOR_WAYPOINTS} trigger={fitTrigger} />

              {/* Remaining corridor route */}
              <Polyline
                positions={selected ? tracking.remainingPath : CORRIDOR_WAYPOINTS}
                pathOptions={{
                  color: '#98ADA2',
                  weight: 4,
                  opacity: 0.85,
                  dashArray: '8 6',
                }}
              />

              {/* Completed progress polyline */}
              {selected && trackingProgress > 0 && (
                <Polyline
                  positions={tracking.completedPath}
                  pathOptions={{
                    color: isLight ? '#1F5D45' : '#B5DF4F',
                    weight: 5,
                    opacity: 0.96,
                  }}
                />
              )}

              {/* Origin Marker */}
              <Marker position={CORRIDOR_ORIGIN.coords} icon={originIcon}>
                <Popup>
                  <div className="mod-popup">
                    <div className="mod-popup-head">
                      <b>Origin · {selected?.origin || CORRIDOR_ORIGIN.name}</b>
                      <span>Dispatch hub</span>
                    </div>
                    <div className="popup-coordinates">
                      <span>Latitude: {CORRIDOR_ORIGIN.coords[0].toFixed(6)}</span>
                      <span>Longitude: {CORRIDOR_ORIGIN.coords[1].toFixed(6)}</span>
                    </div>
                  </div>
                </Popup>
              </Marker>

              {/* Destination Marker */}
              <Marker position={CORRIDOR_DEST.coords} icon={destIcon}>
                <Popup>
                  <div className="mod-popup">
                    <div className="mod-popup-head">
                      <b>Destination · {selected?.destination || CORRIDOR_DEST.name}</b>
                      <span>Receiving market hub</span>
                    </div>
                    <div className="popup-coordinates">
                      <span>Latitude: {CORRIDOR_DEST.coords[0].toFixed(6)}</span>
                      <span>Longitude: {CORRIDOR_DEST.coords[1].toFixed(6)}</span>
                    </div>
                  </div>
                </Popup>
              </Marker>

              {/* Simulated Vehicle Marker */}
              {selected && (
                <Marker
                  position={tracking.position}
                  icon={vehicleIcon}
                  zIndexOffset={600}
                >
                  <Popup>
                    <div className="mod-popup">
                      <div className="mod-popup-head">
                        <b>Simulated Vehicle · {selected.shipment_id}</b>
                        <span>{selected.status} · Not live GPS</span>
                      </div>
                      <div className="mod-popup-metrics">
                        <span>
                          Route progress <b>{trackingProgress}%</b>
                        </span>
                        <span>
                          Expected <b>{selected.expected_hours} hours</b>
                        </span>
                        <span>
                          Actual{' '}
                          <b>
                            {selected.actual_hours != null
                              ? `${selected.actual_hours} hours`
                              : 'Pending'}
                          </b>
                        </span>
                      </div>
                      <div className="popup-coordinates">
                        <span>Sim. Lat: {tracking.position[0].toFixed(6)}</span>
                        <span>Sim. Lng: {tracking.position[1].toFixed(6)}</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              )}
            </MapContainer>
          </div>

          {/* Shipment Timeline Panel */}
          <div className="sh-timeline-panel">
            <div className="sh-timeline-head">
              <div>
                <span className="ks-eyebrow">{t('sh.timeline')}</span>
                <h3>{selected ? selected.shipment_id : 'No shipment selected'}</h3>
              </div>
              {selected && (
                <StatusBadge tone={getStatusTone(selected.status)} dot>
                  {selected.status}
                </StatusBadge>
              )}
            </div>

            {selected ? (
              <>
                <div className="sh-progress-block">
                  <div className="sh-progress-label">
                    <span>Simulated route progress</span>
                    <strong>{trackingProgress}%</strong>
                  </div>
                  <div className="sh-progress-bar">
                    <span style={{ width: `${Math.min(100, Math.max(0, trackingProgress))}%` }} />
                  </div>
                  <div className="sh-sim-coords">
                    <span>
                      Sim. pos: {tracking.position[0].toFixed(6)},{' '}
                      {tracking.position[1].toFixed(6)}
                    </span>
                  </div>
                </div>

                <ol className="sh-timeline" aria-label="Shipment lifecycle progress">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const isCompleted = idx < timelineIdx
                    const isCurrent = idx === timelineIdx
                    const stepClass = isCurrent
                      ? isSelectedDelayed
                        ? 'is-delayed'
                        : 'is-current'
                      : isCompleted
                      ? 'is-done'
                      : 'is-pending'

                    return (
                      <li key={step.key} className={`sh-timeline-step ${stepClass}`}>
                        <span className="sh-timeline-dot" aria-hidden="true">
                          {isCompleted ? <CheckCircle2 size={14} /> : idx + 1}
                        </span>
                        <div className="sh-timeline-copy">
                          <b>
                            {step.label}
                            {isCurrent && isSelectedDelayed && (
                              <StatusBadge tone="danger">Delayed</StatusBadge>
                            )}
                          </b>
                          <small>
                            {isCurrent
                              ? `Current stage · ${trackingProgress}%`
                              : isCompleted
                              ? 'Completed'
                              : `Target ${step.targetProgress}%`}
                          </small>
                        </div>
                      </li>
                    )
                  })}
                </ol>

                <div className="sh-duration-grid">
                  <div className="sh-duration-item">
                    <span>{t('sh.expectedDur')}</span>
                    <strong>{selected.expected_hours} hours</strong>
                  </div>
                  <div className="sh-duration-item">
                    <span>{t('sh.actualDur')}</span>
                    <strong>
                      {selected.actual_hours != null
                        ? `${selected.actual_hours} hours`
                        : 'Pending'}
                    </strong>
                  </div>
                </div>

                <Button
                  variant="primary"
                  block
                  loading={advancingId === selected.shipment_id}
                  onClick={() => handleAdvance(selected)}
                >
                  Advance to {getNextTransition(selected.status).status}
                  <ArrowRight size={15} aria-hidden="true" />
                </Button>
              </>
            ) : (
              <EmptyState
                icon={Truck}
                title="No shipment selected"
                description="Create a shipment or select a row below to inspect its timeline and simulated GPS position."
                action={
                  setPage && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setPage('Route Intelligence')}
                    >
                      <Route size={14} aria-hidden="true" /> Open Route Intelligence
                    </Button>
                  )
                }
              />
            )}
          </div>
        </div>

        <div className="sh-map-disclaimer">
          <Radio size={13} aria-hidden="true" />
          <span>
            Simulated GPS marker is interpolated along the Nashik–Pune corridor based on each
            shipment&apos;s stored progress %. Live external GPS tracking is not connected.
          </span>
        </div>
      </Card>

      {/* Shipments Table */}
      <Card>
        <div className="mod-filter-bar">
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('sh.search')}
            aria-label="Search shipments"
          />

          <div className="sh-status-filters" role="group" aria-label="Filter by shipment status">
            {STATUS_OPTIONS.map((status) => (
              <button
                type="button"
                key={status}
                className={`sh-filter-chip ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'All' ? t('common.all') : tStatus(status)}
              </button>
            ))}
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch('')
                  setStatusFilter('All')
                }}
              >
                <FilterX size={14} aria-hidden="true" /> Clear
              </Button>
            )}
          </div>
        </div>

        <DataTable
          headers={[
            'Shipment ID',
            'Batch ID',
            'Vehicle',
            'Driver',
            'Origin → Destination',
            'Status',
            'Progress',
            'Expected',
            'Actual',
            'Action',
          ]}
        >
          {loading ? (
            <SkeletonRows columns={10} rows={4} />
          ) : filteredShipments.length === 0 ? (
            <tr>
              <td colSpan={10}>
                <EmptyState
                  icon={PackageSearch}
                  title={hasFilters ? 'No matching shipments' : 'No shipments created yet'}
                  description={
                    hasFilters
                      ? 'Adjust your search query or status filter to view shipments.'
                      : 'Create a shipment directly or score a route in Route Intelligence first.'
                  }
                  action={
                    hasFilters ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSearch('')
                          setStatusFilter('All')
                        }}
                      >
                        Clear filters
                      </Button>
                    ) : (
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => setCreateOpen(true)}
                        >
                          <Plus size={14} aria-hidden="true" /> Create shipment
                        </Button>
                        {setPage && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setPage('Route Intelligence')}
                          >
                            <Route size={14} aria-hidden="true" /> Route Intelligence
                          </Button>
                        )}
                      </div>
                    )
                  }
                />
              </td>
            </tr>
          ) : (
            filteredShipments.map((row) => {
              const isSelected = selected?.shipment_id === row.shipment_id
              const vehObj = row.vehicle_id ? vehicleById[row.vehicle_id] : null
              const drvObj = row.driver_id ? driverById[row.driver_id] : null
              const vehicleDisplay = row.vehicle || vehObj?.vehicle_type || null
              const driverDisplay = row.driver || drvObj?.name || null
              const pct = Math.max(0, Math.min(100, Number(row.progress) || 0))

              return (
                <tr
                  key={row.shipment_id}
                  className={isSelected ? 'sh-row-selected' : 'sh-row-clickable'}
                  onClick={() => setSelectedId(row.shipment_id)}
                >
                  <td>
                    <span className="mod-batch-chip">{row.shipment_id}</span>
                  </td>
                  <td className="ks-mono" style={{ fontSize: '0.75rem' }}>
                    {row.batch_id}
                  </td>
                  <td>
                    {vehicleDisplay ? (
                      vehicleDisplay
                    ) : (
                      <span className="sh-omitted" title="GET /api/shipments does not return vehicle_id">
                        — (Not in API)
                      </span>
                    )}
                  </td>
                  <td>
                    {driverDisplay ? (
                      driverDisplay
                    ) : (
                      <span className="sh-omitted" title="GET /api/shipments does not return driver_id">
                        — (Not in API)
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="sh-route-cell">
                      <b>{row.origin}</b>
                      <ArrowRight size={12} aria-hidden="true" />
                      <b>{row.destination}</b>
                    </span>
                  </td>
                  <td>
                    <StatusBadge tone={getStatusTone(row.status)} dot>
                      {tStatus(row.status)}
                    </StatusBadge>
                  </td>
                  <td>
                    <div className="sh-table-progress">
                      <span>{pct}%</span>
                      <div className="sh-progress-bar sh-progress-bar--sm">
                        <span style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </td>
                  <td className="ks-mono" style={{ fontSize: '0.75rem' }}>
                    {row.expected_hours} h
                  </td>
                  <td className="ks-mono" style={{ fontSize: '0.75rem' }}>
                    {row.actual_hours != null ? `${row.actual_hours} h` : '—'}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={advancingId === row.shipment_id}
                      onClick={() => handleAdvance(row)}
                    >
                      {t('common.advance')}
                    </Button>
                  </td>
                </tr>
              )
            })
          )}
        </DataTable>
      </Card>

      {/* Create Shipment Modal (Real API or Jump to Route Intelligence) */}
      {createOpen && (
        <Modal
          title="Create shipment"
          subtitle="Dispatch directly via /api/shipments/create or score in Route Intelligence"
          onClose={() => setCreateOpen(false)}
        >
          <div className="sh-modal-recommend">
            <div>
              <b>Need optimal vehicle scoring first?</b>
              <p>Use Route Intelligence to compare road compatibility and load fit.</p>
            </div>
            {setPage && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setCreateOpen(false)
                  setPage('Route Intelligence')
                }}
              >
                <Route size={14} aria-hidden="true" /> Route Intelligence
              </Button>
            )}
          </div>

          <form onSubmit={handleCreateShipment} noValidate>
            {createError && <AlertBanner variant="error">{createError}</AlertBanner>}
            <div className="form-grid">
              {batches.length > 0 ? (
                <Select label="Produce batch" name="batch_id" wrapperClassName="mod-span-2">
                  {batches.map((b) => (
                    <option key={b.batch_id} value={b.batch_id}>
                      {b.batch_id} · {b.vegetable} ({Number(b.quantity_kg).toLocaleString()} kg)
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  label="Produce batch ID"
                  name="batch_id"
                  defaultValue="AG-DEMO-001"
                  wrapperClassName="mod-span-2"
                  required
                />
              )}

              <Select label="Vehicle" name="vehicle_id" required>
                {(availableVehicles.length > 0 ? availableVehicles : vehicles).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.vehicle_type} ({v.registration})
                  </option>
                ))}
              </Select>

              <Select label="Driver" name="driver_id" required>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>

              <Input
                label="Destination"
                name="destination"
                defaultValue="Pune, Maharashtra"
                wrapperClassName="mod-span-2"
                required
              />
            </div>

            <div className="ks-modal-footer">
              <Button variant="secondary" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" loading={creating}>
                {creating ? 'Creating…' : 'Create shipment'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
