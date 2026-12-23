import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Truck,
  Plus,
  RefreshCw,
  ThermometerSnowflake,
  ShieldCheck,
  UserCheck,
  Fuel,
  Gauge,
  CornerUpRight,
  Weight,
  FilterX,
  Image as ImageIcon,
} from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  LoadingState,
  Modal,
  SearchInput,
  StatusBadge,
} from './ui'
import { useLanguage } from '../i18n/LanguageContext'

const vehiclePhotoModules = import.meta.glob(
  '/src/assets/vehicles/*.{jpg,jpeg,png,webp}',
  { eager: true, import: 'default' }
)

function getVehiclePhoto(vehicleType) {
  const slug = String(vehicleType || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  for (const [path, src] of Object.entries(vehiclePhotoModules)) {
    const file = path.split('/').pop() || ''
    if (file.replace(/\.[^.]+$/, '').toLowerCase() === slug) return src
  }
  return null
}

export function VehicleCatalogueView({ api }) {
  const { t, tStatus } = useLanguage()
  const [vehicles, setVehicles] = useState([])
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [search, setSearch] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState('All')
  const [protectionFilter, setProtectionFilter] = useState('All')

  const [modalOpen, setModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const loadFleet = useCallback(async () => {
    setLoading(true)
    setError('')
    const [vehRes, drvRes] = await Promise.allSettled([api('/vehicles'), api('/drivers')])

    if (vehRes.status === 'fulfilled' && Array.isArray(vehRes.value)) {
      setVehicles(vehRes.value)
    } else {
      setVehicles([])
      const reason = vehRes.status === 'rejected' ? vehRes.reason : null
      setError(
        reason?.message === 'Failed to fetch' || reason instanceof TypeError
          ? 'Unable to reach /api/vehicles. Confirm the FastAPI backend is running.'
          : reason?.message || 'Failed to load fleet catalogue.'
      )
    }

    if (drvRes.status === 'fulfilled' && Array.isArray(drvRes.value)) {
      setDrivers(drvRes.value)
    }

    setLoading(false)
  }, [api])

  useEffect(() => {
    loadFleet()
  }, [loadFleet])

  const driverByVehicleId = useMemo(() => {
    const map = {}
    drivers.forEach((d) => {
      if (d.vehicle_id) map[d.vehicle_id] = d
    })
    return map
  }, [drivers])

  const fleetStats = useMemo(() => {
    const availableCount = vehicles.filter((v) => v.available).length
    const refrigeratedCount = vehicles.filter((v) => v.refrigerated).length
    const totalCapacity = vehicles.reduce((sum, v) => sum + (Number(v.capacity_kg) || 0), 0)
    return { availableCount, refrigeratedCount, totalCapacity }
  }, [vehicles])

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase()
    return vehicles.filter((v) => {
      const driver = driverByVehicleId[v.id]
      if (availabilityFilter === 'Available' && !v.available) return false
      if (availabilityFilter === 'Unavailable' && v.available) return false
      if (protectionFilter === 'Refrigerated' && !v.refrigerated) return false
      if (protectionFilter === 'Insulated' && !v.insulated) return false
      if (protectionFilter === 'Standard' && (v.refrigerated || v.insulated)) return false
      if (q) {
        const hit = [v.vehicle_type, v.registration, driver?.name, driver?.licence]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(q))
        if (!hit) return false
      }
      return true
    })
  }, [vehicles, driverByVehicleId, search, availabilityFilter, protectionFilter])

  const hasFilters =
    Boolean(search.trim()) || availabilityFilter !== 'All' || protectionFilter !== 'All'

  function clearFilters() {
    setSearch('')
    setAvailabilityFilter('All')
    setProtectionFilter('All')
  }

  async function handleAddVehicle(e) {
    e.preventDefault()
    setFormError('')
    const form = new FormData(e.target)
    const vehicleType = String(form.get('vehicle_type') || '').trim()
    const registration = String(form.get('registration') || '').trim()
    const capacityKg = Number(form.get('capacity'))
    const refrigerated = form.get('refrigerated') === 'on'
    const insulated = form.get('insulated') === 'on'

    if (!vehicleType || !registration) {
      setFormError('Vehicle type and registration number are required.')
      return
    }
    if (!Number.isFinite(capacityKg) || capacityKg <= 0) {
      setFormError('Enter a valid payload capacity greater than 0 kg.')
      return
    }

    setSubmitting(true)
    try {
      const created = await api(
        `/vehicles?vehicle_type=${encodeURIComponent(
          vehicleType
        )}&registration=${encodeURIComponent(
          registration
        )}&capacity_kg=${capacityKg}&refrigerated=${refrigerated}&insulated=${insulated}`,
        { method: 'POST' }
      )
      setModalOpen(false)
      setMessage(
        `Added ${created.vehicle_type} (${created.registration}) to the fleet catalogue.`
      )
      await loadFleet()
    } catch (err) {
      setFormError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/vehicles. Confirm the FastAPI backend is running.'
          : err?.message || 'Failed to add vehicle.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fl-root">
      <div className="page-heading">
        <div>
          <span className="ks-eyebrow">{t('fl.eyebrow')}</span>
          <h1>{t('fl.title')}</h1>
          <p>{t('fl.subtitle')}</p>
        </div>
        <div className="fl-header-actions">
          <Button variant="secondary" onClick={loadFleet} loading={loading}>
            {!loading && <RefreshCw size={15} aria-hidden="true" />}
            {t('common.refresh')}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setFormError('')
              setModalOpen(true)
            }}
          >
            <Plus size={16} aria-hidden="true" /> {t('common.addVehicle')}
          </Button>
        </div>
      </div>

      {/* Fleet KPI Summary */}
      <div className="mod-summary-row">
        <div className="mod-summary-tile">
          <span>
            <Truck size={14} aria-hidden="true" /> {t('fl.totalFleet')}
          </span>
          <strong>{vehicles.length}</strong>
          <small>Registered assets</small>
        </div>
        <div className="mod-summary-tile tone-success">
          <span>
            <ShieldCheck size={14} aria-hidden="true" /> {t('fl.availableNow')}
          </span>
          <strong>{fleetStats.availableCount}</strong>
          <small>Ready for route assignment</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <ThermometerSnowflake size={14} aria-hidden="true" /> {t('fl.refrigerated')}
          </span>
          <strong>{fleetStats.refrigeratedCount}</strong>
          <small>Active cold-chain units</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <Weight size={14} aria-hidden="true" /> {t('fl.totalCap')}
          </span>
          <strong>{fleetStats.totalCapacity.toLocaleString()} kg</strong>
          <small>Combined payload rating</small>
        </div>
      </div>

      {message && <AlertBanner variant="success">{message}</AlertBanner>}
      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {/* Filter Toolbar */}
      <Card className="fl-fleet-toolbar">
        <SearchInput
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('fl.search')}
          aria-label="Search fleet vehicles"
        />
        <div className="mod-filter-selects">
          <select
            className="ks-select mod-filter-select"
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="All">All availability</option>
            <option value="Available">Available</option>
            <option value="Unavailable">Unavailable</option>
          </select>

          <select
            className="ks-select mod-filter-select"
            value={protectionFilter}
            onChange={(e) => setProtectionFilter(e.target.value)}
            aria-label="Filter by protection type"
          >
            <option value="All">All protection types</option>
            <option value="Refrigerated">Refrigerated</option>
            <option value="Insulated">Insulated</option>
            <option value="Standard">Standard only</option>
          </select>

          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <FilterX size={14} aria-hidden="true" /> Clear
            </Button>
          )}
        </div>
      </Card>

      {/* Fleet Asset Cards */}
      {loading && vehicles.length === 0 ? (
        <Card>
          <LoadingState message="Loading fleet catalogue…" />
        </Card>
      ) : filteredVehicles.length === 0 ? (
        <Card>
          <EmptyState
            icon={Truck}
            title={hasFilters ? 'No vehicles match your filters' : 'No fleet assets found'}
            description={
              hasFilters
                ? 'Clear or adjust your search and filter options to view registered vehicles.'
                : 'Add a vehicle to start building the KrishiSetu transport catalogue.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                  <Plus size={14} aria-hidden="true" /> Add vehicle
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="fl-fleet-grid">
          {filteredVehicles.map((v) => {
            const driver = driverByVehicleId[v.id] || null
            const photoSrc = getVehiclePhoto(v.vehicle_type)
            return (
              <Card key={v.id} className={`fl-vehicle-card ${!v.available ? 'is-unavailable' : ''}`}>
                {/* Fleet Vehicle Photo (with placeholder fallback) */}
                <div
                  className={`fl-vehicle-photo ${photoSrc ? 'has-photo' : ''}`.trim()}
                  aria-label={`${v.vehicle_type} photo`}
                >
                  {photoSrc ? (
                    <img
                      src={photoSrc}
                      alt={v.vehicle_type}
                      className="fl-vehicle-photo-img"
                      loading="lazy"
                    />
                  ) : (
                    <>
                      <Truck size={34} strokeWidth={1.35} aria-hidden="true" />
                      <span className="fl-photo-caption">
                        <ImageIcon size={11} aria-hidden="true" />
                        Fleet photo placeholder
                      </span>
                    </>
                  )}
                  <div className="fl-photo-badge">
                    <StatusBadge tone={v.available ? 'success' : 'danger'} dot>
                      {v.available ? tStatus('Available') : tStatus('Unavailable')}
                    </StatusBadge>
                  </div>
                </div>

                <div className="fl-vehicle-content">
                  <div className="fl-vehicle-head">
                    <h3>{v.vehicle_type}</h3>
                    <span className="fl-reg-plate">{v.registration}</span>
                  </div>

                  <div className="fl-protection-tags">
                    {v.refrigerated ? (
                      <StatusBadge tone="primary">
                        <ThermometerSnowflake size={11} aria-hidden="true" /> Refrigerated
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral">Non-refrigerated</StatusBadge>
                    )}
                    {v.insulated ? (
                      <StatusBadge tone="secondary">Insulated</StatusBadge>
                    ) : (
                      <StatusBadge tone="neutral">Standard body</StatusBadge>
                    )}
                  </div>

                  <div className="fl-spec-grid">
                    <div className="fl-spec-item">
                      <span>
                        <Weight size={12} aria-hidden="true" /> Capacity
                      </span>
                      <strong>{Number(v.capacity_kg).toLocaleString()} kg</strong>
                    </div>
                    <div className="fl-spec-item">
                      <span>
                        <Gauge size={12} aria-hidden="true" /> Ground clearance
                      </span>
                      <strong>{v.ground_clearance} mm</strong>
                    </div>
                    <div className="fl-spec-item">
                      <span>
                        <CornerUpRight size={12} aria-hidden="true" /> Turning radius
                      </span>
                      <strong>{v.turning_radius} m</strong>
                    </div>
                    <div className="fl-spec-item">
                      <span>
                        <Fuel size={12} aria-hidden="true" /> Fuel efficiency
                      </span>
                      <strong>{v.fuel_efficiency} km/L</strong>
                    </div>
                  </div>

                  <div className="fl-driver-box">
                    <UserCheck size={14} aria-hidden="true" />
                    {driver ? (
                      <div className="fl-driver-info">
                        <span className="fl-driver-label">{t('fl.assignedDriver')}</span>
                        <b>{driver.name}</b>
                        <span>
                          {driver.contact} · <span className="ks-mono">{driver.licence}</span>
                        </span>
                      </div>
                    ) : (
                      <div className="fl-driver-info is-empty">
                        <span className="fl-driver-label">{t('fl.assignedDriver')}</span>
                        <b>{t('fl.unassigned')}</b>
                        <span>Assign during dispatch workflow</span>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Preserved Add Vehicle Modal */}
      {modalOpen && (
        <Modal
          title="Add vehicle"
          subtitle="Register a new fleet asset via /api/vehicles"
          onClose={() => setModalOpen(false)}
        >
          <form onSubmit={handleAddVehicle} noValidate>
            {formError && <AlertBanner variant="error">{formError}</AlertBanner>}
            <div className="form-grid">
              <Input
                label="Vehicle type"
                name="vehicle_type"
                placeholder="e.g. Insulated Van"
                required
              />
              <Input
                label="Registration number"
                name="registration"
                placeholder="e.g. MH-15-XY-1234"
                required
              />
              <Input
                label="Payload capacity (kg)"
                name="capacity"
                type="number"
                min="1"
                step="any"
                placeholder="e.g. 2500"
                wrapperClassName="mod-span-2"
                required
              />
              <Checkbox label="Refrigerated" name="refrigerated" />
              <Checkbox label="Insulated" name="insulated" />
            </div>
            <p className="fl-modal-note">
              Default ground clearance (210 mm), turning radius (7.0 m), and fuel efficiency
              (8.0 km/L) are assigned by the backend API when creating a new asset.
            </p>
            <div className="ks-modal-footer">
              <Button variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" loading={submitting}>
                {submitting ? 'Saving…' : 'Save vehicle'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
