import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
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
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import {
  Warehouse,
  PackageSearch,
  Route,
  Thermometer,
  AlertTriangle,
  Plus,
} from 'lucide-react'
import {
  Button,
  Input,
  Select,
  Checkbox,
  StatusBadge,
  GradeBadge,
  resolveStatusTone,
  Card,
  CardHeader,
  AlertBanner,
  TableToolbar,
  DataTable,
  Modal,
  SkeletonRows,
  EmptyState,
} from './components/ui'
import { LoginView } from './components/LoginView'
import { AppShell } from './components/AppShell'
import { OverviewDashboard } from './components/OverviewDashboard'
import { FarmersView } from './components/FarmersView'
import { InventoryView } from './components/InventoryView'
import { WarehousesView } from './components/WarehousesView'
import { RouteIntelligenceView } from './components/RouteIntelligenceView'
import { VehicleCatalogueView } from './components/VehicleCatalogueView'
import { ShipmentsView } from './components/ShipmentsView'
import { LanguageSelectModal } from './components/LanguageSelectModal'
import { BrandSplashLoader } from './components/BrandSplashLoader'
import { LanguageProvider, useLanguage } from './i18n/LanguageContext'
import { ThemeProvider } from './theme/ThemeContext'
import './styles.css'

const API = (import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/$/, '')
const SESSION_KEY = 'krishisetu-session'
const LANG_PICKED_KEY = 'krishisetu-prelogin-language-selected'

const forestPinIcon = new L.DivIcon({
  className: 'ks-map-pin',
  html: '<div class="ks-map-pin-inner"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 22],
  popupAnchor: [0, -20],
})

async function api(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Request failed')
  return res.json()
}

function FitMapBounds({ positions }) {
  const map = useMap()
  useEffect(() => {
    if (!positions?.length) return
    if (positions.length === 1) {
      map.setView(positions[0], 11)
    } else {
      map.fitBounds(positions, { padding: [35, 35], maxZoom: 11 })
    }
  }, [positions, map])
  return null
}

function Overview({ refresh, setPage }) {
  return <OverviewDashboard api={api} refresh={refresh} setPage={setPage} />
}

function BatchPage() {
  return <FarmersView api={api} />
}

function Warehouses() {
  return <WarehousesView api={api} />
}

function Storage() {
  const { t, tStatus } = useLanguage()
  const [reading, setReading] = useState({
    temperature: 6.4,
    humidity: 75.2,
    stock_kg: 1284.5,
    source: 'simulated',
    status: 'Optimal',
  })

  async function refresh() {
    setReading(await api('/storage/simulate?warehouse_id=1', { method: 'POST' }))
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="ks-eyebrow">{t('st.eyebrow')}</span>
          <h1>{t('st.title')}</h1>
          <p>{t('st.subtitle')}</p>
        </div>
        <Button variant="secondary" onClick={refresh}>
          {t('common.runSimulation')}
        </Button>
      </div>

      <div className="sensor-grid">
        <div className="sensor-card">
          <span>
            <Thermometer aria-hidden="true" /> {t('st.temperature')}
          </span>
          <strong>{reading.temperature}°C</strong>
          <small>{t('st.targetTemp')}</small>
        </div>
        <div className="sensor-card">
          <span>
            <PackageSearch aria-hidden="true" /> {t('st.humidity')}
          </span>
          <strong>{reading.humidity}%</strong>
          <small>{t('st.targetHum')}</small>
        </div>
        <div className="sensor-card">
          <span>
            <Warehouse aria-hidden="true" /> {t('st.stock')}
          </span>
          <strong>{reading.stock_kg} kg</strong>
          <small>{t('st.currentInv')}</small>
        </div>
        <div className={`sensor-card status-${reading.status.toLowerCase()}`}>
          <span>
            <AlertTriangle aria-hidden="true" /> {t('st.status')}
          </span>
          <strong>{tStatus(reading.status)}</strong>
          <small>{reading.source}</small>
        </div>
      </div>
    </>
  )
}

function RouteIntelligence({ setPage }) {
  return <RouteIntelligenceView api={api} setPage={setPage} />
}

function GenericPage({ name }) {
  const { t, tNav, tStatus } = useLanguage()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('')

  const endpoint = {
    Inventory: '/inventory',
    'Vehicle Catalogue': '/vehicles',
    Shipments: '/shipments',
    Retailers: '/retailers',
    'Spoilage Risk': '/spoilage',
    'NGO Redistribution': '/ngos',
    Composting: '/compost',
  }[name]

  async function load() {
    setLoading(true)
    try {
      setRows(await api(endpoint))
    } catch {
      setRows([])
    }
    setLoading(false)
  }

  useEffect(() => {
    setFilter('')
    setMessage('')
    if (endpoint) load()
  }, [name])

  async function vehicleAction(e) {
    e.preventDefault()
    const form = new FormData(e.target)
    await api(
      `/vehicles?vehicle_type=${encodeURIComponent(
        form.get('vehicle_type')
      )}&registration=${encodeURIComponent(form.get('registration'))}&capacity_kg=${form.get(
        'capacity'
      )}&refrigerated=${form.get('refrigerated') === 'on'}&insulated=${
        form.get('insulated') === 'on'
      }`,
      { method: 'POST' }
    )
    setModal(null)
    setMessage('Vehicle catalogue updated')
    load()
  }

  async function updateShipment(row, status, progress) {
    const result = await api(
      `/shipments/${row.shipment_id}/status?status=${encodeURIComponent(
        status
      )}&progress=${progress}`,
      { method: 'PATCH' }
    )
    setMessage(`Shipment ${result.shipment_id} moved to ${status}`)
    load()
  }

  const configs = {
    Inventory: ['Batch', 'Vegetable', 'Quantity', 'Location', 'Status'],
    'Vehicle Catalogue': ['Vehicle', 'Registration', 'Capacity', 'Features', 'Availability'],
    Shipments: ['Shipment', 'Batch', 'Route', 'Status', 'Progress', 'Action'],
    Retailers: ['Retailer', 'Produce', 'Received', 'Remaining', 'Status'],
    'Spoilage Risk': ['Batch', 'Vegetable', 'Freshness', 'Risk', 'Decision', 'Action'],
    'NGO Redistribution': ['NGO', 'Available quantity', 'Quality status', 'History', 'Action'],
    Composting: ['Waste batch', 'Vegetable', 'Quantity', 'Partner', 'Status', 'Action'],
  }

  const headers = configs[name] || ['Item', 'Details', 'Value', 'Status', 'Action']

  function renderCell(header, value, colIndex) {
    if (colIndex === 0) {
      return <span className="ks-table-primary">{value}</span>
    }
    if (['Status', 'Availability', 'Risk', 'Quality status', 'Freshness'].includes(header)) {
      return (
        <StatusBadge tone={resolveStatusTone(value)} dot>
          {tStatus(value)}
        </StatusBadge>
      )
    }
    if (header === 'Registration') {
      return <span className="ks-mono">{value}</span>
    }
    return value
  }

  function rowData(row) {
    if (name === 'Inventory') {
      return [row.batch_id, row.vegetable, `${row.quantity_kg} kg`, row.location, row.status]
    }
    if (name === 'Vehicle Catalogue') {
      return [
        row.vehicle_type,
        row.registration,
        `${row.capacity_kg} kg`,
        `${row.refrigerated ? 'Refrigerated' : 'Standard'}${row.insulated ? ' · Insulated' : ''}`,
        row.available ? 'Available' : 'Unavailable',
      ]
    }
    if (name === 'Shipments') {
      return [
        row.shipment_id,
        row.batch_id,
        `${row.origin} → ${row.destination}`,
        row.status,
        `${row.progress}%`,
      ]
    }
    if (name === 'Retailers') {
      return [
        row.name,
        row.vegetable,
        `${row.received_kg} kg`,
        `${row.remaining_kg} kg`,
        row.status,
      ]
    }
    if (name === 'Spoilage Risk') {
      return [row.batch_id, row.vegetable, row.freshness, row.risk, row.action]
    }
    if (name === 'NGO Redistribution') {
      return [row.name, `${row.quantity_kg} kg`, row.quality_status, row.history]
    }
    if (name === 'Composting') {
      return [row.id, row.vegetable, `${row.quantity_kg} kg`, row.partner, row.status]
    }
    return [row.name || row.id || 'Record', 'Connected', 'Current', 'Active', 'View']
  }

  const visible = rows.filter((row) =>
    JSON.stringify(row).toLowerCase().includes(filter.toLowerCase())
  )
  const shipmentPositions = [
    [19.9975, 73.7898],
    [18.5204, 73.8567],
  ]

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="ks-eyebrow">{t('gen.eyebrow')}</span>
          <h1>{tNav(name)}</h1>
          <p>{t('gen.subtitle')}</p>
        </div>
        {name === 'Vehicle Catalogue' && (
          <Button variant="primary" onClick={() => setModal('vehicle')}>
            <Plus size={16} aria-hidden="true" /> {t('common.addVehicle')}
          </Button>
        )}
        {name === 'Shipments' && (
          <Button variant="primary" onClick={() => setModal('shipment')}>
            <Plus size={16} aria-hidden="true" /> {t('common.createShipment')}
          </Button>
        )}
        {name === 'Retailers' && (
          <Button variant="primary" onClick={() => setModal('sales')}>
            <Plus size={16} aria-hidden="true" /> {t('common.updateSales')}
          </Button>
        )}
      </div>

      {message && <AlertBanner variant="success">{message}</AlertBanner>}

      {name === 'Shipments' && (
        <Card className="shipment-map-panel">
          <div className="map-toolbar">
            <div>
              <b>Shipment tracking map</b>
              <small>Simulated GPS · No real-time external tracking</small>
            </div>
            <div className="selected-coordinates">
              <span>ORIGIN 19.997500, 73.789800</span>
              <span>DEST 18.520400, 73.856700</span>
            </div>
          </div>
          <div className="map-container-body">
            <MapContainer
              center={[19.25, 73.82]}
              zoom={8}
              style={{ height: '100%', width: '100%', minHeight: 280 }}
              zoomControl={false}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <ZoomControl position="topright" />
              <ScaleControl position="bottomleft" />
              <FitMapBounds positions={shipmentPositions} />
              <Polyline
                positions={shipmentPositions}
                pathOptions={{ color: '#C79A52', weight: 4, opacity: 0.9, dashArray: '8 6' }}
              />
              <Marker icon={forestPinIcon} position={shipmentPositions[0]}>
                <Popup>
                  <b>Nashik origin</b>
                  <div className="popup-coordinates">
                    <span>Latitude: 19.997500</span>
                    <span>Longitude: 73.789800</span>
                  </div>
                </Popup>
              </Marker>
              <Marker icon={forestPinIcon} position={shipmentPositions[1]}>
                <Popup>
                  <b>Pune destination</b>
                  <div className="popup-coordinates">
                    <span>Latitude: 18.520400</span>
                    <span>Longitude: 73.856700</span>
                  </div>
                </Popup>
              </Marker>
            </MapContainer>
          </div>
        </Card>
      )}

      <Card>
        <TableToolbar
          searchValue={filter}
          onSearchChange={(e) => setFilter(e.target.value)}
          searchPlaceholder={`Search ${name.toLowerCase()}…`}
          count={visible.length}
        />
        <DataTable headers={headers}>
          {loading ? (
            <SkeletonRows columns={headers.length} rows={4} />
          ) : visible.length === 0 ? (
            <tr>
              <td colSpan={headers.length}>
                <EmptyState
                  icon={PackageSearch}
                  title={`No ${name.toLowerCase()} records found`}
                  description={
                    filter
                      ? 'Try adjusting your search query to find matching records.'
                      : 'Records will appear here once created or connected to the backend.'
                  }
                />
              </td>
            </tr>
          ) : (
            visible.map((row, i) => (
              <tr key={row.id || row.shipment_id || row.batch_id || i}>
                {rowData(row).map((cell, j) => (
                  <td key={j}>{renderCell(headers[j], cell, j)}</td>
                ))}
                {name === 'Shipments' && (
                  <td>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        updateShipment(
                          row,
                          row.status === 'Assigned'
                            ? 'Ready for Dispatch'
                            : row.status === 'Ready for Dispatch'
                            ? 'In Transit'
                            : row.status === 'In Transit'
                            ? 'Delivered'
                            : 'Assigned',
                          row.status === 'Assigned'
                            ? 10
                            : row.status === 'Ready for Dispatch'
                            ? 35
                            : row.status === 'In Transit'
                            ? 100
                            : 0
                        )
                      }
                    >
                      Advance
                    </Button>
                  </td>
                )}
                {name === 'Spoilage Risk' && (
                  <td>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        const r = await api(
                          `/spoilage/${row.batch_id}/verify?safe_for_consumption=true`,
                          { method: 'POST' }
                        )
                        setMessage(`${r.batch_id}: ${r.decision}`)
                        load()
                      }}
                    >
                      Verify
                    </Button>
                  </td>
                )}
                {name === 'NGO Redistribution' && (
                  <td>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        const r = await api(
                          `/ngos/${row.id}/request?quantity_kg=${row.quantity_kg}&batch_id=AG-DEMO-001`,
                          { method: 'POST' }
                        )
                        setMessage(`${r.request_id}: ${r.status}`)
                      }}
                    >
                      Request
                    </Button>
                  </td>
                )}
                {name === 'Composting' && (
                  <td>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        const r = await api(`/compost/${row.id}/collect`, { method: 'POST' })
                        setMessage(`${r.waste_id}: ${r.status}`)
                        load()
                      }}
                    >
                      Collect
                    </Button>
                  </td>
                )}
              </tr>
            ))
          )}
        </DataTable>
      </Card>

      {modal === 'vehicle' && (
        <Modal
          title="Add vehicle"
          subtitle="Register a new fleet asset"
          onClose={() => setModal(null)}
        >
          <form onSubmit={vehicleAction}>
            <div className="form-grid">
              <Input label="Vehicle type" name="vehicle_type" required />
              <Input label="Registration" name="registration" required />
              <Input label="Capacity (kg)" name="capacity" type="number" required />
              <Checkbox label="Refrigerated" name="refrigerated" />
              <Checkbox label="Insulated" name="insulated" />
            </div>
            <div className="ks-modal-footer">
              <Button variant="secondary" onClick={() => setModal(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save vehicle
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'shipment' && (
        <Modal
          title="Create shipment"
          subtitle="Route-scored dispatch workflow"
          onClose={() => setModal(null)}
        >
          <p className="route-note-modal">
            Go to <b>Route Intelligence</b> to score vehicles and create an assigned shipment.
          </p>
          <div className="ks-modal-footer">
            <Button variant="primary" onClick={() => setModal(null)}>
              Got it
            </Button>
          </div>
        </Modal>
      )}

      {modal === 'sales' && (
        <Modal
          title="Update daily sales"
          subtitle="Subtract sales and recorded losses"
          onClose={() => setModal(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.target)
              const r = await api(
                `/retailers/${f.get('retailer')}/sales?sold_kg=${f.get('sold')}&loss_kg=${
                  f.get('loss') || 0
                }`,
                { method: 'POST' }
              )
              setMessage(`Sales updated. ${r.remaining_kg} kg remaining`)
              setModal(null)
              load()
            }}
          >
            <div className="form-grid">
              <Select label="Retailer" name="retailer">
                <option value="1">Pune Fresh Market</option>
                <option value="2">Mumbai Organic Bazaar</option>
              </Select>
              <Input label="Sold quantity (kg)" name="sold" type="number" required />
              <Input label="Recorded losses (kg)" name="loss" type="number" defaultValue="0" />
            </div>
            <div className="ks-modal-footer">
              <Button variant="secondary" onClick={() => setModal(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Update stock
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}

const SECTION_SLUGS = {
  Overview: 'overview',
  Farmers: 'farmers',
  Inventory: 'inventory',
  Warehouses: 'warehouses',
  'Vehicle Catalogue': 'vehicles',
  'Route Intelligence': 'routes',
  Shipments: 'shipments',
  Retailers: 'retailers',
  'NGO Redistribution': 'ngo',
  Composting: 'composting',
  'Storage Monitor': 'storage',
  'Spoilage Risk': 'spoilage',
}

function App() {
  const [session, setSession] = useState(() =>
    JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
  )
  const [showSplash, setShowSplash] = useState(false)
  const [languageConfirmed, setLanguageConfirmed] = useState(() => {
    try {
      return localStorage.getItem(LANG_PICKED_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [page, setPage] = useState('Overview')
  const [dashboardRefresh, setDashboardRefresh] = useState(0)

  useEffect(() => {
    const section = !session ? 'login' : SECTION_SLUGS[page] || 'overview'
    document.documentElement.dataset.section = section
  }, [session, page])

  function handleLanguageConfirmed() {
    localStorage.setItem(LANG_PICKED_KEY, 'true')
    setLanguageConfirmed(true)
  }

  if (!session) {
    return (
      <>
        <LoginView
          api={api}
          onLogin={(s) => {
            localStorage.setItem(SESSION_KEY, JSON.stringify(s))
            setShowSplash(true)
            setSession(s)
          }}
        />
        {!languageConfirmed && (
          <LanguageSelectModal onConfirm={handleLanguageConfirmed} />
        )}
      </>
    )
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(LANG_PICKED_KEY)
    setLanguageConfirmed(false)
    setShowSplash(false)
    setSession(null)
    setPage('Overview')
  }

  function triggerDashboardRefresh() {
    setDashboardRefresh((n) => n + 1)
  }

  let content
  if (page === 'Overview') content = <Overview refresh={dashboardRefresh} setPage={setPage} />
  else if (page === 'Farmers') content = <BatchPage />
  else if (page === 'Inventory') content = <InventoryView api={api} />
  else if (page === 'Warehouses') content = <Warehouses />
  else if (page === 'Storage Monitor') content = <Storage />
  else if (page === 'Vehicle Catalogue') content = <VehicleCatalogueView api={api} />
  else if (page === 'Route Intelligence') content = <RouteIntelligence setPage={setPage} />
  else if (page === 'Shipments') {
    content = (
      <ShipmentsView
        api={api}
        setPage={setPage}
        onDataChange={triggerDashboardRefresh}
      />
    )
  } else content = <GenericPage name={page} />

  return (
    <AppShell
      page={page}
      setPage={setPage}
      session={session}
      onLogout={logout}
    >
      {content}
      {showSplash && (
        <BrandSplashLoader onComplete={() => setShowSplash(false)} />
      )}
    </AppShell>
  )
}

createRoot(document.getElementById('root')).render(
  <ThemeProvider>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </ThemeProvider>
)
