import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import {
  Users,
  PackageSearch,
  Warehouse,
  Truck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Leaf,
  Recycle,
  Thermometer,
  Route,
  RefreshCw,
  ArrowUpRight,
  FlaskConical,
  Activity,
} from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  CardHeader,
  EmptyState,
  LoadingState,
  StatusBadge,
  resolveStatusTone,
} from './ui'
import { useLanguage } from '../i18n/LanguageContext'
import { useTheme } from '../theme/ThemeContext'

// Existing weekly waste reduction trend from the original Overview module (synthetic).
const SYNTHETIC_WASTE_TREND = [
  { name: 'Mon', lost: 18, redirected: 12 },
  { name: 'Tue', lost: 14, redirected: 18 },
  { name: 'Wed', lost: 12, redirected: 21 },
  { name: 'Thu', lost: 9, redirected: 25 },
  { name: 'Fri', lost: 7, redirected: 28 },
  { name: 'Sat', lost: 5, redirected: 31 },
  { name: 'Sun', lost: 4, redirected: 34 },
]

const SHIPMENT_STATUS_META = {
  Assigned: { color: '#9BB0A1', label: 'Assigned' },
  'Ready for Dispatch': { color: '#E4A843', label: 'Ready for Dispatch' },
  'In Transit': { color: '#B5DF4F', label: 'In Transit' },
  Delayed: { color: '#E66353', label: 'Delayed' },
  Delivered: { color: '#45D97B', label: 'Delivered' },
}

const CHART_TOOLTIP_STYLE = {
  backgroundColor: 'rgba(12, 32, 20, 0.92)',
  backdropFilter: 'blur(12px)',
  border: '1px solid rgba(255, 255, 255, 0.22)',
  borderRadius: '10px',
  boxShadow: '0 10px 28px rgba(4, 14, 8, 0.45)',
  fontSize: '12px',
  color: '#F4F7F2',
}

function shortWarehouseName(name) {
  if (!name) return 'Facility'
  return name
    .replace(/\s+Cold Storage Hub/i, ' Hub')
    .replace(/\s+Central Agro Warehouse/i, ' Central')
    .replace(/\s+Rural Storage Point/i, ' Rural')
}

export function OverviewDashboard({ api, refresh = 0, setPage }) {
  const { t, tStatus } = useLanguage()
  const { theme } = useTheme()
  const isLight = theme === 'light'
  const chartColors = {
    primary: isLight ? '#1F5D45' : '#B5DF4F',
    occupied: isLight ? '#1F5D45' : '#45D97B',
    available: isLight ? '#E1DDD1' : 'rgba(255,255,255,0.18)',
    lost: isLight ? '#B8544A' : '#E66353',
    grid: isLight ? '#E1DDD1' : 'rgba(255,255,255,0.10)',
    tick: isLight ? '#6C7B72' : 'rgba(220,235,220,0.72)',
    dotStroke: isLight ? '#FFFFFF' : '#0F261A',
    pieStroke: isLight ? '#FFFFFF' : 'rgba(12,32,20,0.6)',
  }
  const tooltipStyle = isLight
    ? {
        backgroundColor: '#FFFFFF',
        border: '1px solid #DFDBD0',
        borderRadius: '8px',
        boxShadow: '0 8px 20px rgba(28, 43, 36, 0.12)',
        fontSize: '12px',
        color: '#1C2B24',
      }
    : CHART_TOOLTIP_STYLE
  const [dashboard, setDashboard] = useState(null)
  const [batches, setBatches] = useState([])
  const [warehouses, setWarehouses] = useState([])
  const [shipments, setShipments] = useState([])
  const [spoilage, setSpoilage] = useState([])
  const [ngos, setNgos] = useState([])
  const [compost, setCompost] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState(null)

  const loadAll = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true)
      else setLoading(true)
      setError('')

      const results = await Promise.allSettled([
        api('/dashboard'),
        api('/batches'),
        api('/warehouses'),
        api('/shipments'),
        api('/spoilage'),
        api('/ngos'),
        api('/compost'),
      ])

      const [dashRes, batchRes, whRes, shipRes, spoilRes, ngoRes, compRes] = results

      if (dashRes.status === 'fulfilled') {
        setDashboard(dashRes.value)
      } else {
        setError(
          'Unable to load overview metrics from the backend API. Confirm the FastAPI server is running.'
        )
      }
      if (batchRes.status === 'fulfilled' && Array.isArray(batchRes.value)) {
        setBatches(batchRes.value)
      }
      if (whRes.status === 'fulfilled' && Array.isArray(whRes.value)) {
        setWarehouses(whRes.value)
      }
      if (shipRes.status === 'fulfilled' && Array.isArray(shipRes.value)) {
        setShipments(shipRes.value)
      }
      if (spoilRes.status === 'fulfilled' && Array.isArray(spoilRes.value)) {
        setSpoilage(spoilRes.value)
      }
      if (ngoRes.status === 'fulfilled' && Array.isArray(ngoRes.value)) {
        setNgos(ngoRes.value)
      }
      if (compRes.status === 'fulfilled' && Array.isArray(compRes.value)) {
        setCompost(compRes.value)
      }

      setLastUpdated(new Date())
      setLoading(false)
      setRefreshing(false)
    },
    [api]
  )

  useEffect(() => {
    loadAll(false)
  }, [loadAll, refresh])

  const batchVolumeKg = useMemo(
    () => batches.reduce((sum, b) => sum + (Number(b.quantity_kg) || 0), 0),
    [batches]
  )

  const storageTotals = useMemo(() => {
    const capacity = warehouses.reduce((sum, w) => sum + (Number(w.capacity) || 0), 0)
    const occupied = warehouses.reduce((sum, w) => sum + (Number(w.occupied) || 0), 0)
    const available =
      warehouses.length > 0
        ? warehouses.reduce((sum, w) => sum + (Number(w.available) || 0), 0)
        : Number(dashboard?.available_capacity) || 0
    const utilizationPct = capacity > 0 ? Math.round((occupied / capacity) * 100) : 0
    return { capacity, occupied, available, utilizationPct }
  }, [warehouses, dashboard])

  const warehouseChartData = useMemo(
    () =>
      warehouses.map((w) => {
        const cap = Number(w.capacity) || 0
        const occ = Number(w.occupied) || 0
        const avail = Number(w.available) || Math.max(0, cap - occ)
        const util = cap > 0 ? Math.round((occ / cap) * 100) : 0
        return {
          name: shortWarehouseName(w.name),
          fullName: w.name,
          storageType: w.storage_type,
          occupied: occ,
          available: avail,
          utilizationPct: util,
        }
      }),
    [warehouses]
  )

  const shipmentStatusData = useMemo(() => {
    const counts = new Map()
    shipments.forEach((s) => {
      const key = s.status || 'Assigned'
      counts.set(key, (counts.get(key) || 0) + 1)
    })
    return Array.from(counts.entries()).map(([status, value]) => ({
      name: SHIPMENT_STATUS_META[status]?.label || status,
      value,
      color: SHIPMENT_STATUS_META[status]?.color || '#4D6C70',
    }))
  }, [shipments])

  const ngoTotalKg = useMemo(
    () => ngos.reduce((sum, n) => sum + (Number(n.quantity_kg) || 0), 0),
    [ngos]
  )

  const highRiskBatch = useMemo(
    () => spoilage.find((item) => String(item.risk).toLowerCase() === 'high') || spoilage[0],
    [spoilage]
  )

  const delayedShipment = useMemo(
    () => shipments.find((s) => String(s.status).toLowerCase() === 'delayed') || null,
    [shipments]
  )

  const priorityAlerts = useMemo(() => {
    const alerts = [
      {
        id: 'storage-warning',
        severity: 'warning',
        severityLabel: 'Warning',
        tag: 'Demo',
        title: 'Storage temperature elevated',
        detail: 'Nashik Cold Storage Hub · 9.2°C (target 4–8°C)',
        target: 'Storage Monitor',
        actionLabel: 'Inspect sensors',
        icon: Thermometer,
      },
      {
        id: 'spoilage-critical',
        severity: 'critical',
        severityLabel: 'Critical',
        tag: highRiskBatch ? 'Active batch' : 'Demo',
        title: highRiskBatch
          ? `High spoilage risk · ${highRiskBatch.vegetable}`
          : 'High spoilage risk detected',
        detail: highRiskBatch
          ? `Batch ${highRiskBatch.batch_id} · Freshness: ${highRiskBatch.freshness} · ${highRiskBatch.storage_days} days stored`
          : 'Batch AG-260118-A4C · Tomato · Verification required',
        target: 'Spoilage Risk',
        actionLabel: 'Review quality',
        icon: AlertTriangle,
      },
    ]

    if ((dashboard?.delayed_shipments || 0) > 0 || delayedShipment) {
      alerts.push({
        id: 'shipment-delayed',
        severity: 'warning',
        severityLabel: 'Warning',
        tag: 'Live API',
        title: `Shipment delayed (${dashboard?.delayed_shipments || 1})`,
        detail: delayedShipment
          ? `${delayedShipment.shipment_id} · ${delayedShipment.origin} → ${delayedShipment.destination} · ${delayedShipment.expected_hours} hours expected`
          : 'Active route requires dispatch follow-up',
        target: 'Shipments',
        actionLabel: 'Track shipments',
        icon: Truck,
      })
    } else {
      alerts.push({
        id: 'shipment-clear',
        severity: 'positive',
        severityLabel: 'On track',
        tag: 'Live API',
        title: 'No delayed shipments',
        detail:
          shipments.length > 0
            ? `${dashboard?.active_shipments || 0} active · ${dashboard?.completed_deliveries || 0} completed deliveries`
            : '0 delays reported · Nashik–Pune corridor (248 km demo route) ready',
        target: 'Shipments',
        actionLabel: 'View shipments',
        icon: CheckCircle2,
      })
    }

    return alerts
  }, [dashboard, delayedShipment, highRiskBatch, shipments.length])

  const recentActivity = useMemo(() => {
    const items = []

    batches
      .slice(-3)
      .reverse()
      .forEach((b) => {
        items.push({
          id: `batch-${b.batch_id}`,
          type: 'Harvest Batch',
          title: `${b.batch_id} · ${b.vegetable}`,
          detail: `${Number(b.quantity_kg).toLocaleString()} kg · Grade ${b.quality}${
            b.farmer ? ` · ${b.farmer}` : ''
          }`,
          meta: b.harvest_date || 'Registered',
          status: b.status,
          target: 'Farmers',
          source: 'API',
        })
      })

    shipments
      .slice(-3)
      .reverse()
      .forEach((s) => {
        items.push({
          id: `ship-${s.shipment_id}`,
          type: 'Shipment',
          title: `${s.shipment_id} · ${s.origin} → ${s.destination}`,
          detail: `Batch ${s.batch_id} · ${s.progress}% · ${
            s.actual_hours ?? s.expected_hours
          } hours`,
          meta: s.status,
          status: s.status,
          target: 'Shipments',
          source: 'API',
        })
      })

    compost.slice(0, 2).forEach((c) => {
      items.push({
        id: `compost-${c.id}`,
        type: 'Composting',
        title: `${c.id} · ${c.vegetable}`,
        detail: `${Number(c.quantity_kg).toLocaleString()} kg · ${c.partner}`,
        meta: c.status,
        status: c.status,
        target: 'Composting',
        source: 'Demo',
      })
    })

    ngos.slice(0, 1).forEach((n) => {
      items.push({
        id: `ngo-${n.id}`,
        type: 'NGO',
        title: n.name,
        detail: `${Number(n.quantity_kg).toLocaleString()} kg available · ${n.history}`,
        meta: n.quality_status,
        status: n.quality_status,
        target: 'NGO Redistribution',
        source: 'Demo',
      })
    })

    return items.slice(0, 7)
  }, [batches, shipments, compost, ngos])

  const wasteSummary = useMemo(() => {
    const redirected = SYNTHETIC_WASTE_TREND.reduce((s, d) => s + d.redirected, 0)
    const lost = SYNTHETIC_WASTE_TREND.reduce((s, d) => s + d.lost, 0)
    const ratio = redirected + lost > 0 ? Math.round((redirected / (redirected + lost)) * 100) : 0
    return { redirected, lost, ratio }
  }, [])

  if (loading && !dashboard) {
    return <LoadingState message="Loading KrishiSetu command center…" />
  }

  return (
    <div className="ov-root">
      {/* Page Header */}
      <div className="ov-header">
        <div>
          <div className="ov-header-meta">
            <span className="ks-eyebrow">{t('ov.eyebrow')}</span>
            <span className="ov-demo-chip">
              <FlaskConical size={12} aria-hidden="true" />
              {t('ov.demoChip')}
            </span>
          </div>
          <h1>{t('ov.title')}</h1>
          <p>
            {t('ov.subtitle')}
            {lastUpdated && (
              <span className="ov-updated">
                {' '}
                · {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </p>
        </div>

        <div className="ov-header-actions">
          <Button
            variant="secondary"
            onClick={() => loadAll(true)}
            loading={refreshing}
            aria-label={t('common.refresh')}
          >
            {!refreshing && <RefreshCw size={15} aria-hidden="true" />}
            {t('common.refresh')}
          </Button>
          <Button variant="primary" onClick={() => setPage('Route Intelligence')}>
            <Route size={16} aria-hidden="true" /> {t('common.planShipment')}
          </Button>
        </div>
      </div>

      {error && <AlertBanner variant="error">{error}</AlertBanner>}

      {/* Primary Operations Summary Area */}
      <section className="ov-summary-band" aria-label="Primary operations summary">
        <div className="ov-summary-top">
          <div>
            <h2>{t('ov.primarySummary')}</h2>
            <p>
              {t('ov.primaryDesc')}
              {warehouses.length > 0 && (
                <>
                  {' '}
                  · {storageTotals.occupied.toLocaleString()} /{' '}
                  {storageTotals.capacity.toLocaleString()} kg
                </>
              )}
            </p>
          </div>
          <div className="ov-summary-corridor">
            <span>Nashik → Pune corridor</span>
            <strong>248 km · {t('common.demo')}</strong>
          </div>
        </div>

        <div className="ov-summary-grid">
          <button
            type="button"
            className="ov-summary-stat"
            onClick={() => setPage('Farmers')}
          >
            <span className="ov-stat-label">
              <Users size={14} aria-hidden="true" /> {t('ov.farmers')}
            </span>
            <strong className="ov-stat-value">{dashboard?.farmers ?? 0}</strong>
            <small className="ov-stat-sub">Active producer profiles</small>
          </button>

          <button
            type="button"
            className="ov-summary-stat"
            onClick={() => setPage('Inventory')}
          >
            <span className="ov-stat-label">
              <PackageSearch size={14} aria-hidden="true" /> {t('ov.batchVolume')}
            </span>
            <strong className="ov-stat-value">
              {batchVolumeKg.toLocaleString()} <span className="ov-unit">kg</span>
            </strong>
            <small className="ov-stat-sub">{dashboard?.batches ?? batches.length} tracked batches</small>
          </button>

          <button
            type="button"
            className="ov-summary-stat"
            onClick={() => setPage('Warehouses')}
          >
            <span className="ov-stat-label">
              <Warehouse size={14} aria-hidden="true" /> {t('ov.storageUtil')}
            </span>
            <strong className="ov-stat-value">
              {storageTotals.utilizationPct}
              <span className="ov-unit">%</span>
            </strong>
            <div className="ov-stat-bar" aria-hidden="true">
              <span style={{ width: `${Math.min(100, storageTotals.utilizationPct)}%` }} />
            </div>
            <small className="ov-stat-sub">
              {storageTotals.occupied.toLocaleString()} / {storageTotals.capacity.toLocaleString()} kg
            </small>
          </button>

          <button
            type="button"
            className="ov-summary-stat"
            onClick={() => setPage('Warehouses')}
          >
            <span className="ov-stat-label">
              <Warehouse size={14} aria-hidden="true" /> {t('ov.availableStorage')}
            </span>
            <strong className="ov-stat-value">
              {storageTotals.available.toLocaleString()} <span className="ov-unit">kg</span>
            </strong>
            <small className="ov-stat-sub">
              Across {dashboard?.warehouses ?? warehouses.length} warehouses
            </small>
          </button>

          <button
            type="button"
            className="ov-summary-stat"
            onClick={() => setPage('Shipments')}
          >
            <span className="ov-stat-label">
              <Truck size={14} aria-hidden="true" /> {t('ov.activeShipments')}
            </span>
            <strong className="ov-stat-value">{dashboard?.active_shipments ?? 0}</strong>
            <small className="ov-stat-sub">
              {dashboard?.vehicles ?? 0} fleet vehicles registered
            </small>
          </button>
        </div>
      </section>

      {/* Supporting Metric Cards */}
      <section className="ov-kpi-strip" aria-label="Supporting operational metrics">
        <button
          type="button"
          className={`ov-kpi-card ${
            (dashboard?.delayed_shipments || 0) > 0 ? 'tone-danger' : 'tone-neutral'
          }`}
          onClick={() => setPage('Shipments')}
        >
          <div className="ov-kpi-top">
            <span>{t('ov.delayedShipments')}</span>
            <Clock size={15} aria-hidden="true" />
          </div>
          <strong>{dashboard?.delayed_shipments ?? 0}</strong>
          <small>
            {(dashboard?.delayed_shipments || 0) > 0 ? 'Requires follow-up' : 'No delays reported'}
          </small>
        </button>

        <button
          type="button"
          className="ov-kpi-card tone-success"
          onClick={() => setPage('Shipments')}
        >
          <div className="ov-kpi-top">
            <span>{t('ov.completedDeliveries')}</span>
            <CheckCircle2 size={15} aria-hidden="true" />
          </div>
          <strong>{dashboard?.completed_deliveries ?? 0}</strong>
          <small>Delivered shipments</small>
        </button>

        <button
          type="button"
          className="ov-kpi-card tone-danger"
          onClick={() => setPage('Spoilage Risk')}
        >
          <div className="ov-kpi-top">
            <span>{t('ov.spoilageAlerts')}</span>
            <StatusBadge tone="warning">{t('common.demo')}</StatusBadge>
          </div>
          <strong>{dashboard?.spoilage_alerts ?? 0}</strong>
          <small>
            {spoilage.length} batch{spoilage.length === 1 ? '' : 'es'} in assessment queue
          </small>
        </button>

        <button
          type="button"
          className="ov-kpi-card tone-primary"
          onClick={() => setPage('NGO Redistribution')}
        >
          <div className="ov-kpi-top">
            <span>{t('ov.ngoRedistribution')}</span>
            <StatusBadge tone="warning">{t('common.demo')}</StatusBadge>
          </div>
          <strong>
            {dashboard?.ngo_donations ?? 0}{' '}
            <span className="ov-kpi-inline-unit">donations</span>
          </strong>
          <small>{ngoTotalKg.toLocaleString()} kg listed across {ngos.length} partners</small>
        </button>

        <button
          type="button"
          className="ov-kpi-card tone-secondary"
          onClick={() => setPage('Composting')}
        >
          <div className="ov-kpi-top">
            <span>{t('ov.compostRedirected')}</span>
            <StatusBadge tone="warning">{t('common.demo')}</StatusBadge>
          </div>
          <strong>
            {(dashboard?.compost_kg ?? 0).toLocaleString()}{' '}
            <span className="ov-kpi-inline-unit">kg</span>
          </strong>
          <small>Organic waste diverted from landfill</small>
        </button>
      </section>

      {/* Analytics Row: Waste Reduction Trend + Storage Utilization */}
      <div className="ov-charts-primary">
        <Card padded>
          <CardHeader
            title={t('ov.wasteTrend')}
            subtitle={t('ov.wasteTrendSub')}
            action={
              <div className="ov-card-badges">
                <StatusBadge tone="warning">{t('common.synthetic')}</StatusBadge>
                <StatusBadge tone="success">{wasteSummary.ratio}% diverted</StatusBadge>
              </div>
            }
          />
          <div className="ov-chart-legend">
            <span>
              <i style={{ backgroundColor: chartColors.primary }} /> {t('ov.redirectedKg')}
            </span>
            <span>
              <i style={{ backgroundColor: chartColors.lost }} /> {t('ov.lostKg')}
            </span>
          </div>
          <div className="ov-chart-box">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart
                data={SYNTHETIC_WASTE_TREND}
                margin={{ top: 8, right: 10, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="ksWasteRedirected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chartColors.primary} stopOpacity={isLight ? 0.16 : 0.32} />
                    <stop offset="100%" stopColor={chartColors.primary} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.grid} />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: chartColors.tick, fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: chartColors.tick, fontSize: 12 }}
                  unit=" kg"
                  width={54}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isLight ? '#1C2B24' : '#F4F7F2' }}
                  labelStyle={{ color: chartColors.primary, fontWeight: 600 }}
                  formatter={(value, name) => [`${value} kg`, name]}
                />
                <Area
                  type="monotone"
                  dataKey="redirected"
                  name="Redirected"
                  stroke={chartColors.primary}
                  strokeWidth={2.5}
                  fill="url(#ksWasteRedirected)"
                  activeDot={{ r: 4.5, fill: chartColors.primary, stroke: chartColors.dotStroke, strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="lost"
                  name="Lost"
                  stroke={chartColors.lost}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="transparent"
                  activeDot={{ r: 4, fill: chartColors.lost, stroke: chartColors.dotStroke, strokeWidth: 1.5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card padded>
          <CardHeader
            title={t('ov.storageByFacility')}
            subtitle={t('ov.storageByFacilitySub')}
            action={
              <button
                type="button"
                className="ov-inline-link"
                onClick={() => setPage('Warehouses')}
              >
                {t('ov.openNetwork')} <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            }
          />
          {warehouseChartData.length > 0 ? (
            <>
              <div className="ov-chart-legend">
                <span>
                  <i style={{ backgroundColor: chartColors.occupied }} /> {t('ov.occupiedKg')}
                </span>
                <span>
                  <i style={{ backgroundColor: chartColors.available }} /> {t('ov.availableKg')}
                </span>
              </div>
              <div className="ov-chart-box">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart
                    data={warehouseChartData}
                    margin={{ top: 8, right: 10, left: -6, bottom: 0 }}
                    barSize={34}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.grid} />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: chartColors.tick, fontSize: 12 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: chartColors.tick, fontSize: 12 }}
                      tickFormatter={(v) => `${v >= 1000 ? `${v / 1000}k` : v}`}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: isLight ? '#1C2B24' : '#F4F7F2' }}
                      labelStyle={{ color: chartColors.primary, fontWeight: 600 }}
                      formatter={(value, name) => [`${Number(value).toLocaleString()} kg`, name]}
                      labelFormatter={(label, payload) => {
                        const row = payload?.[0]?.payload
                        return row
                          ? `${row.fullName} (${row.utilizationPct}% utilized)`
                          : label
                      }}
                    />
                    <Bar
                      dataKey="occupied"
                      name="Occupied"
                      stackId="cap"
                      fill={chartColors.occupied}
                      radius={[0, 0, 4, 4]}
                    />
                    <Bar
                      dataKey="available"
                      name="Available"
                      stackId="cap"
                      fill={chartColors.available}
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <EmptyState
              icon={Warehouse}
              title="No warehouse data"
              description="Facility utilization will render once warehouses are returned by the API."
            />
          )}
        </Card>
      </div>

      {/* Operations Row: Shipment Distribution + Priority Alerts */}
      <div className="ov-ops-row">
        <Card padded>
          <CardHeader
            title={t('ov.shipmentDist')}
            subtitle={t('ov.shipmentDistSub')}
            action={
              <button
                type="button"
                className="ov-inline-link"
                onClick={() => setPage('Shipments')}
              >
                {t('ov.allShipments')} <ArrowUpRight size={13} aria-hidden="true" />
              </button>
            }
          />
          {shipmentStatusData.length > 0 ? (
            <div className="ov-donut-layout">
              <div className="ov-donut-wrap">
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={shipmentStatusData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                      stroke={chartColors.pieStroke}
                      strokeWidth={2}
                    >
                      {shipmentStatusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: isLight ? '#1C2B24' : '#F4F7F2' }}
                      formatter={(value, name) => [
                        `${value} shipment${value === 1 ? '' : 's'}`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="ov-donut-center">
                  <strong>{shipments.length}</strong>
                  <span>Total</span>
                </div>
              </div>

              <div className="ov-status-legend">
                {shipmentStatusData.map((item) => {
                  const pct = Math.round((item.value / shipments.length) * 100)
                  return (
                    <div className="ov-status-legend-row" key={item.name}>
                      <span className="ov-status-legend-label">
                        <i style={{ backgroundColor: item.color }} />
                        {item.name}
                      </span>
                      <span className="ov-status-legend-val">
                        <b>{item.value}</b> ({pct}%)
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Truck}
              title="No shipments dispatched yet"
              description="Assign a vehicle in Route Intelligence to populate live shipment status distribution."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setPage('Route Intelligence')}
                >
                  <Route size={14} aria-hidden="true" /> Open Route Intelligence
                </Button>
              }
            />
          )}
        </Card>

        <Card padded>
          <CardHeader
            title={t('ov.priorityAlerts')}
            subtitle={t('ov.priorityAlertsSub')}
          />
          <div className="ov-alert-stack">
            {priorityAlerts.map((alert) => {
              const Icon = alert.icon
              const badgeTone =
                alert.severity === 'critical'
                  ? 'danger'
                  : alert.severity === 'warning'
                  ? 'warning'
                  : 'success'
              return (
                <button
                  type="button"
                  key={alert.id}
                  className={`ov-alert-card severity-${alert.severity}`}
                  onClick={() => setPage(alert.target)}
                >
                  <span className={`ov-alert-icon severity-${alert.severity}`} aria-hidden="true">
                    <Icon size={17} />
                  </span>
                  <div className="ov-alert-body">
                    <div className="ov-alert-title-row">
                      <b>{alert.title}</b>
                      <StatusBadge tone={badgeTone}>{alert.severityLabel}</StatusBadge>
                    </div>
                    <p>{alert.detail}</p>
                    <div className="ov-alert-foot">
                      <span className="ov-alert-source">{alert.tag}</span>
                      <span className="ov-alert-cta">
                        {alert.actionLabel} <ArrowUpRight size={12} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </Card>
      </div>

      {/* Recent Operational Activity */}
      <Card>
        <div className="ov-activity-head">
          <div className="ov-activity-title">
            <Activity size={16} aria-hidden="true" />
            <div>
              <h3>{t('ov.recentActivity')}</h3>
              <p>{t('ov.recentActivitySub')}</p>
            </div>
          </div>
          <span className="ov-activity-count">{recentActivity.length} entries</span>
        </div>

        {recentActivity.length > 0 ? (
          <div className="ov-activity-list">
            {recentActivity.map((item) => (
              <button
                type="button"
                className="ov-activity-row"
                key={item.id}
                onClick={() => setPage(item.target)}
              >
                <div className="ov-activity-type">
                  <span className="ov-activity-kind">{item.type}</span>
                  {item.source === 'Demo' && <StatusBadge tone="warning">Demo</StatusBadge>}
                </div>
                <div className="ov-activity-main">
                  <b>{item.title}</b>
                  <p>{item.detail}</p>
                </div>
                <div className="ov-activity-status">
                  <StatusBadge tone={resolveStatusTone(item.status)} dot>
                    {tStatus(item.status)}
                  </StatusBadge>
                </div>
                <ArrowUpRight className="ov-activity-arrow" size={14} aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Activity}
            title="No recent operational records"
            description="Activity appears automatically as harvest batches, shipments, and diversion records are loaded."
          />
        )}
      </Card>
    </div>
  )
}
