import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  ZoomControl,
  ScaleControl,
  useMap,
} from 'react-leaflet'
import L from 'leaflet'
import {
  Warehouse,
  MapPin,
  Copy,
  Check,
  Maximize2,
  RefreshCw,
  ThermometerSnowflake,
  Layers,
} from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  EmptyState,
  LoadingState,
  StatusBadge,
} from './ui'
import { useLanguage } from '../i18n/LanguageContext'

function createPinIcon(isSelected) {
  return new L.DivIcon({
    className: 'ks-map-pin',
    html: `<div class="ks-map-pin-inner ${isSelected ? 'is-selected' : ''}"></div>`,
    iconSize: isSelected ? [28, 28] : [22, 22],
    iconAnchor: isSelected ? [14, 28] : [11, 22],
    popupAnchor: [0, isSelected ? -26 : -20],
  })
}

const defaultPinIcon = createPinIcon(false)
const selectedPinIcon = createPinIcon(true)

function FitWarehouseMap({ positions, fitAllTrigger }) {
  const map = useMap()
  useEffect(() => {
    if (!positions?.length) return
    if (positions.length === 1) {
      map.flyTo(positions[0], 12, { duration: 0.55 })
    } else {
      map.fitBounds(positions, { padding: [46, 46], maxZoom: 11 })
    }
  }, [positions, fitAllTrigger, map])
  return null
}

function getUtilizationTone(pct) {
  if (pct >= 90) return 'danger'
  if (pct >= 70) return 'warning'
  return 'primary'
}

export function WarehousesView({ api }) {
  const { t } = useLanguage()
  const [warehouses, setWarehouses] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copiedCoords, setCopiedCoords] = useState(false)
  const [fitAllTrigger, setFitAllTrigger] = useState(0)

  const loadWarehouses = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api('/warehouses')
      const list = Array.isArray(data) ? data : []
      setWarehouses(list)
      setSelectedId((prev) =>
        prev && list.some((w) => w.id === prev) ? prev : list[0]?.id ?? null
      )
    } catch (err) {
      setError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/warehouses. Confirm the FastAPI backend is running.'
          : err?.message || 'Failed to load warehouses.'
      )
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => {
    loadWarehouses()
  }, [loadWarehouses])

  const selected = useMemo(
    () => warehouses.find((w) => w.id === selectedId) || null,
    [warehouses, selectedId]
  )

  const totals = useMemo(() => {
    const capacity = warehouses.reduce((s, w) => s + (Number(w.capacity) || 0), 0)
    const occupied = warehouses.reduce((s, w) => s + (Number(w.occupied) || 0), 0)
    const available = warehouses.reduce(
      (s, w) => s + (Number(w.available) || Math.max(0, (Number(w.capacity) || 0) - (Number(w.occupied) || 0))),
      0
    )
    const pct = capacity > 0 ? Math.round((occupied / capacity) * 100) : 0
    return { capacity, occupied, available, pct }
  }, [warehouses])

  const allPositions = useMemo(
    () => warehouses.map((w) => [w.latitude, w.longitude]),
    [warehouses]
  )

  const [focusAll, setFocusAll] = useState(true)

  function handleSelectWarehouse(warehouse) {
    setSelectedId(warehouse.id)
    setFocusAll(false)
    setCopiedCoords(false)
  }

  function handleFitAll() {
    setFocusAll(true)
    setFitAllTrigger((c) => c + 1)
  }

  function handleCopyCoordinates(warehouse) {
    const text = `${warehouse.latitude.toFixed(6)}, ${warehouse.longitude.toFixed(6)}`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {})
    }
    setCopiedCoords(true)
    setTimeout(() => setCopiedCoords(false), 1800)
  }

  const mapPositions = !focusAll && selected
    ? [[selected.latitude, selected.longitude]]
    : allPositions

  const selectedStats = selected
    ? (() => {
        const cap = Number(selected.capacity) || 0
        const occ = Number(selected.occupied) || 0
        const avail = Number(selected.available) || Math.max(0, cap - occ)
        const pct = cap > 0 ? Math.round((occ / cap) * 100) : 0
        const crops = String(selected.compatibility || '')
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean)
        return { cap, occ, avail, pct, tone: getUtilizationTone(pct), crops }
      })()
    : null

  return (
    <div className="mod-root">
      <div className="page-heading">
        <div>
          <span className="ks-eyebrow">{t('wh.eyebrow')}</span>
          <h1>{t('wh.title')}</h1>
          <p>{t('wh.subtitle')}</p>
        </div>
        <Button variant="secondary" onClick={loadWarehouses} loading={loading}>
          {!loading && <RefreshCw size={15} aria-hidden="true" />}
          {t('common.refresh')}
        </Button>
      </div>

      {/* Network Capacity Summary */}
      <div className="mod-summary-row">
        <div className="mod-summary-tile">
          <span>
            <Layers size={14} aria-hidden="true" /> {t('wh.facilities')}
          </span>
          <strong>{warehouses.length}</strong>
          <small>Registered storage sites</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <Warehouse size={14} aria-hidden="true" /> {t('wh.totalCap')}
          </span>
          <strong>{totals.capacity.toLocaleString()} kg</strong>
          <small>Combined network volume</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <ThermometerSnowflake size={14} aria-hidden="true" /> {t('wh.occupied')}
          </span>
          <strong>
            {totals.occupied.toLocaleString()} kg ({totals.pct}%)
          </strong>
          <small>Currently stored stock</small>
        </div>
        <div className="mod-summary-tile tone-success">
          <span>
            <MapPin size={14} aria-hidden="true" /> {t('wh.availableSpace')}
          </span>
          <strong>{totals.available.toLocaleString()} kg</strong>
          <small>Open intake capacity</small>
        </div>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {loading && warehouses.length === 0 ? (
        <Card>
          <LoadingState message="Loading warehouse directory and map…" />
        </Card>
      ) : warehouses.length === 0 ? (
        <Card>
          <EmptyState
            icon={Warehouse}
            title="No warehouse facilities found"
            description="Warehouse locations will appear here once returned by /api/warehouses."
            action={
              <Button variant="secondary" size="sm" onClick={loadWarehouses}>
                Retry
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="mod-warehouse-grid">
          {/* Facility Directory Pane */}
          <Card className="mod-directory-panel">
            <div className="mod-table-head">
              <div>
                <h3>{t('wh.directory')}</h3>
                <p>Select a warehouse to inspect and focus the map</p>
              </div>
              <StatusBadge tone="neutral">{warehouses.length} sites</StatusBadge>
            </div>

            <div className="mod-directory-list">
              {warehouses.map((w) => {
                const cap = Number(w.capacity) || 0
                const occ = Number(w.occupied) || 0
                const avail = Number(w.available) || Math.max(0, cap - occ)
                const pct = cap > 0 ? Math.round((occ / cap) * 100) : 0
                const tone = getUtilizationTone(pct)
                const isSelected = selected?.id === w.id
                const crops = String(w.compatibility || '')
                  .split(',')
                  .map((c) => c.trim())
                  .filter(Boolean)

                return (
                  <button
                    type="button"
                    key={w.id}
                    className={`mod-facility-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelectWarehouse(w)}
                    aria-pressed={isSelected}
                  >
                    <div className="mod-facility-top">
                      <div className="mod-facility-title">
                        <span className="mod-facility-icon" aria-hidden="true">
                          <Warehouse size={16} />
                        </span>
                        <div>
                          <b>{w.name}</b>
                          <div className="mod-facility-type-row">
                            <StatusBadge tone={isSelected ? 'primary' : 'neutral'}>
                              {w.storage_type}
                            </StatusBadge>
                          </div>
                        </div>
                      </div>
                      <span className={`mod-util-pct tone-${tone}`}>{pct}%</span>
                    </div>

                    <div className="mod-cap-viz">
                      <div className="mod-cap-bar" aria-label={`Capacity utilization ${pct}%`}>
                        <span className={`tone-${tone}`} style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                      <div className="mod-cap-numbers">
                        <span>
                          Occupied: <b>{occ.toLocaleString()} kg</b>
                        </span>
                        <span>
                          Available: <b>{avail.toLocaleString()} kg</b>
                        </span>
                        <span>
                          Total: <b>{cap.toLocaleString()} kg</b>
                        </span>
                      </div>
                    </div>

                    <div className="mod-compat-tags">
                      {crops.map((crop) => (
                        <span key={crop} className="mod-compat-tag">
                          {crop}
                        </span>
                      ))}
                    </div>

                    <div className="mod-facility-coords">
                      <span>Lat {w.latitude.toFixed(6)}</span>
                      <span>Lng {w.longitude.toFixed(6)}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </Card>

          {/* Map + Selected Warehouse Detail Panel */}
          <div className="mod-map-column">
            <Card className="mod-map-card">
              <div className="map-toolbar">
                <div>
                  <b>{t('wh.mapTitle')}</b>
                  <small>OpenStreetMap · Leaflet · Static demo coordinates</small>
                </div>
                <div className="mod-map-toolbar-right">
                  {selected && (
                    <div className="selected-coordinates">
                      <span>LAT {selected.latitude.toFixed(6)}</span>
                      <span>LNG {selected.longitude.toFixed(6)}</span>
                    </div>
                  )}
                  <Button variant="secondary" size="sm" onClick={handleFitAll}>
                    <Maximize2 size={13} aria-hidden="true" /> {t('common.fitAll')}
                  </Button>
                </div>
              </div>

              <div className="mod-map-body">
                <MapContainer
                  center={[19.55, 73.8]}
                  zoom={8}
                  style={{ height: '100%', width: '100%', minHeight: 380 }}
                  zoomControl={false}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <ZoomControl position="topright" />
                  <ScaleControl position="bottomleft" />
                  <FitWarehouseMap positions={mapPositions} fitAllTrigger={fitAllTrigger} />
                  {warehouses.map((w) => {
                    const isSelected = selected?.id === w.id
                    const cap = Number(w.capacity) || 0
                    const occ = Number(w.occupied) || 0
                    const avail = Number(w.available) || Math.max(0, cap - occ)
                    const pct = cap > 0 ? Math.round((occ / cap) * 100) : 0
                    return (
                      <Marker
                        key={w.id}
                        position={[w.latitude, w.longitude]}
                        icon={isSelected ? selectedPinIcon : defaultPinIcon}
                        zIndexOffset={isSelected ? 500 : 0}
                        eventHandlers={{
                          click: () => handleSelectWarehouse(w),
                        }}
                      >
                        <Popup>
                          <div className="mod-popup">
                            <div className="mod-popup-head">
                              <b>{w.name}</b>
                              <span>{w.storage_type}</span>
                            </div>
                            <div className="mod-popup-bar">
                              <span style={{ width: `${Math.min(100, pct)}%` }} />
                            </div>
                            <div className="mod-popup-metrics">
                              <span>
                                Occupied <b>{occ.toLocaleString()} kg</b>
                              </span>
                              <span>
                                Available <b>{avail.toLocaleString()} kg</b>
                              </span>
                              <span>
                                Capacity <b>{cap.toLocaleString()} kg</b> ({pct}%)
                              </span>
                            </div>
                            <div className="popup-coordinates">
                              <span>Latitude: {w.latitude.toFixed(6)}</span>
                              <span>Longitude: {w.longitude.toFixed(6)}</span>
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    )
                  })}
                </MapContainer>
              </div>
            </Card>

            {/* Selected Warehouse Detail Panel */}
            {selected && selectedStats && (
              <Card padded className="mod-detail-panel">
                <div className="mod-detail-head">
                  <div>
                    <div className="mod-detail-eyebrow">
                      <span className="ks-eyebrow">{t('wh.selected')}</span>
                      <StatusBadge tone="primary">{selected.storage_type}</StatusBadge>
                    </div>
                    <h3>{selected.name}</h3>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopyCoordinates(selected)}
                  >
                    {copiedCoords ? (
                      <>
                        <Check size={14} aria-hidden="true" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={14} aria-hidden="true" /> Copy coordinates
                      </>
                    )}
                  </Button>
                </div>

                <div className="mod-detail-grid">
                  <div className="mod-detail-stat">
                    <span>Total Capacity</span>
                    <strong>{selectedStats.cap.toLocaleString()} kg</strong>
                  </div>
                  <div className="mod-detail-stat">
                    <span>Occupied</span>
                    <strong>
                      {selectedStats.occ.toLocaleString()} kg ({selectedStats.pct}%)
                    </strong>
                  </div>
                  <div className="mod-detail-stat">
                    <span>Available</span>
                    <strong className="tone-success">
                      {selectedStats.avail.toLocaleString()} kg
                    </strong>
                  </div>
                  <div className="mod-detail-stat">
                    <span>Full Coordinates</span>
                    <strong className="ks-mono mod-detail-coords">
                      {selected.latitude.toFixed(6)}, {selected.longitude.toFixed(6)}
                    </strong>
                  </div>
                </div>

                <div className="mod-detail-bar-wrap">
                  <div className="mod-cap-bar mod-cap-bar--lg">
                    <span
                      className={`tone-${selectedStats.tone}`}
                      style={{ width: `${Math.min(100, selectedStats.pct)}%` }}
                    />
                  </div>
                  <div className="mod-detail-compat">
                    <span className="mod-detail-compat-label">{t('wh.compatProduce')}</span>
                    <div className="mod-compat-tags">
                      {selectedStats.crops.map((crop) => (
                        <span key={crop} className="mod-compat-tag">
                          {crop}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
