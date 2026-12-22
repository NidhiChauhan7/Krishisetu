import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  PackageSearch,
  RefreshCw,
  Warehouse,
  Clock,
  Layers,
  FilterX,
} from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  DataTable,
  EmptyState,
  GradeBadge,
  SearchInput,
  SkeletonRows,
  StatusBadge,
  resolveStatusTone,
} from './ui'
import { useLanguage } from '../i18n/LanguageContext'

function getShelfLifeMeta(days) {
  const d = Number(days)
  if (!Number.isFinite(d) || d <= 0) {
    return { label: '—', tone: 'neutral', pct: 0 }
  }
  const pct = Math.min(100, Math.round((d / 14) * 100))
  if (d <= 7) return { label: `${d} days`, tone: 'warning', pct, hint: 'Priority rotation' }
  if (d <= 10) return { label: `${d} days`, tone: 'secondary', pct, hint: 'Monitor' }
  return { label: `${d} days`, tone: 'success', pct, hint: 'Stable' }
}

export function InventoryView({ api }) {
  const { t, tStatus } = useLanguage()
  const [inventory, setInventory] = useState([])
  const [batchLookup, setBatchLookup] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [vegetableFilter, setVegetableFilter] = useState('All')
  const [qualityFilter, setQualityFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    const [invRes, batchRes] = await Promise.allSettled([
      api('/inventory'),
      api('/batches'),
    ])

    if (invRes.status === 'fulfilled' && Array.isArray(invRes.value)) {
      setInventory(invRes.value)
    } else {
      setInventory([])
      const reason = invRes.status === 'rejected' ? invRes.reason : null
      setError(
        reason?.message === 'Failed to fetch' || reason instanceof TypeError
          ? 'Unable to reach /api/inventory. Confirm the FastAPI backend is running.'
          : reason?.message || 'Failed to load inventory records.'
      )
    }

    if (batchRes.status === 'fulfilled' && Array.isArray(batchRes.value)) {
      const map = {}
      batchRes.value.forEach((b) => {
        map[b.batch_id] = b
      })
      setBatchLookup(map)
    }

    setLoading(false)
  }, [api])

  useEffect(() => {
    loadData()
  }, [loadData])

  const enrichedRows = useMemo(
    () =>
      inventory.map((row) => {
        const batch = batchLookup[row.batch_id]
        return {
          ...row,
          farmer: batch?.farmer || '',
          quality: batch?.quality || '',
          category: batch?.category || '',
          harvest_date: batch?.harvest_date || '',
        }
      }),
    [inventory, batchLookup]
  )

  const filterOptions = useMemo(() => {
    const vegetables = new Set()
    const qualities = new Set(['A', 'B', 'C'])
    const statuses = new Set()
    enrichedRows.forEach((row) => {
      if (row.vegetable) vegetables.add(row.vegetable)
      if (row.quality) qualities.add(row.quality)
      if (row.status) statuses.add(row.status)
    })
    return {
      vegetables: Array.from(vegetables).sort(),
      qualities: Array.from(qualities).sort(),
      statuses: Array.from(statuses).sort(),
    }
  }, [enrichedRows])

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enrichedRows.filter((row) => {
      if (vegetableFilter !== 'All' && row.vegetable !== vegetableFilter) return false
      if (qualityFilter !== 'All' && row.quality !== qualityFilter) return false
      if (statusFilter !== 'All' && row.status !== statusFilter) return false
      if (q) {
        const matches = [row.batch_id, row.vegetable, row.location, row.farmer, row.status]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(q))
        if (!matches) return false
      }
      return true
    })
  }, [enrichedRows, search, vegetableFilter, qualityFilter, statusFilter])

  const hasFilters =
    Boolean(search.trim()) ||
    vegetableFilter !== 'All' ||
    qualityFilter !== 'All' ||
    statusFilter !== 'All'

  function clearFilters() {
    setSearch('')
    setVegetableFilter('All')
    setQualityFilter('All')
    setStatusFilter('All')
  }

  const summary = useMemo(() => {
    const totalKg = filteredRows.reduce((s, r) => s + (Number(r.quantity_kg) || 0), 0)
    const locations = new Set(filteredRows.map((r) => r.location).filter(Boolean)).size
    const shortShelf = filteredRows.filter((r) => Number(r.shelf_life_days) <= 7).length
    return { totalKg, locations, shortShelf }
  }, [filteredRows])

  return (
    <div className="mod-root">
      <div className="page-heading">
        <div>
          <span className="ks-eyebrow">{t('inv.eyebrow')}</span>
          <h1>{t('inv.title')}</h1>
          <p>{t('inv.subtitle')}</p>
        </div>
        <Button variant="secondary" onClick={loadData} loading={loading}>
          {!loading && <RefreshCw size={15} aria-hidden="true" />}
          {t('common.refresh')}
        </Button>
      </div>

      {/* Inventory Summary Strip */}
      <div className="mod-summary-row">
        <div className="mod-summary-tile">
          <span>
            <Layers size={14} aria-hidden="true" /> {t('inv.visibleBatches')}
          </span>
          <strong>{filteredRows.length}</strong>
          <small>of {enrichedRows.length} total records</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <PackageSearch size={14} aria-hidden="true" /> {t('inv.stockVolume')}
          </span>
          <strong>{summary.totalKg.toLocaleString()} kg</strong>
          <small>Net weight in view</small>
        </div>
        <div className="mod-summary-tile">
          <span>
            <Warehouse size={14} aria-hidden="true" /> {t('inv.locations')}
          </span>
          <strong>{summary.locations}</strong>
          <small>Assigned warehouse hubs</small>
        </div>
        <div className="mod-summary-tile tone-warning">
          <span>
            <Clock size={14} aria-hidden="true" /> {t('inv.shortShelf')}
          </span>
          <strong>{summary.shortShelf}</strong>
          <small>≤ 7 days (demo estimate)</small>
        </div>
      </div>

      {error && (
        <AlertBanner variant="error">
          {error}{' '}
          <button type="button" className="mod-inline-retry" onClick={loadData}>
            Retry
          </button>
        </AlertBanner>
      )}

      <Card>
        <div className="mod-filter-bar">
          <SearchInput
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('inv.search')}
            aria-label="Search inventory batches"
          />

          <div className="mod-filter-selects">
            <select
              className="ks-select mod-filter-select"
              value={vegetableFilter}
              onChange={(e) => setVegetableFilter(e.target.value)}
              aria-label="Filter by vegetable"
            >
              <option value="All">{t('inv.allVeg')}</option>
              {filterOptions.vegetables.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>

            <select
              className="ks-select mod-filter-select"
              value={qualityFilter}
              onChange={(e) => setQualityFilter(e.target.value)}
              aria-label="Filter by quality grade"
            >
              <option value="All">{t('inv.allQual')}</option>
              {filterOptions.qualities.map((q) => (
                <option key={q} value={q}>
                  Grade {q}
                </option>
              ))}
            </select>

            <select
              className="ks-select mod-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="All">{t('inv.allStat')}</option>
              {filterOptions.statuses.map((s) => (
                <option key={s} value={s}>
                  {tStatus(s)}
                </option>
              ))}
            </select>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <FilterX size={14} aria-hidden="true" /> {t('common.clear')}
              </Button>
            )}
          </div>
        </div>

        <DataTable
          headers={[
            'Batch ID',
            'Vegetable',
            'Quality',
            'Quantity',
            'Storage Location',
            'Shelf Life (Demo)',
            'Farmer',
            'Status',
          ]}
        >
          {loading ? (
            <SkeletonRows columns={8} rows={5} />
          ) : filteredRows.length === 0 ? (
            <tr>
              <td colSpan={8}>
                <EmptyState
                  icon={PackageSearch}
                  title={
                    error
                      ? 'Inventory unavailable'
                      : hasFilters
                      ? 'No batches match your filters'
                      : 'No inventory batches found'
                  }
                  description={
                    error
                      ? 'Check that the FastAPI server is running and retry.'
                      : hasFilters
                      ? 'Adjust your search query or clear one or more filters.'
                      : 'Register a harvest batch in the Farmers module to populate inventory.'
                  }
                  action={
                    error ? (
                      <Button variant="secondary" size="sm" onClick={loadData}>
                        Retry
                      </Button>
                    ) : hasFilters ? (
                      <Button variant="secondary" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    ) : null
                  }
                />
              </td>
            </tr>
          ) : (
            filteredRows.map((row) => {
              const shelf = getShelfLifeMeta(row.shelf_life_days)
              return (
                <tr key={row.batch_id}>
                  <td>
                    <span className="mod-batch-chip">{row.batch_id}</span>
                  </td>
                  <td>
                    <div className="mod-cell-stack">
                      <b>{row.vegetable}</b>
                      {row.category && <small>{row.category}</small>}
                    </div>
                  </td>
                  <td>
                    {row.quality ? <GradeBadge grade={row.quality} /> : <span>—</span>}
                  </td>
                  <td className="ks-table-primary">
                    {Number(row.quantity_kg || 0).toLocaleString()} kg
                  </td>
                  <td>{row.location}</td>
                  <td>
                    <div className="mod-shelf-cell">
                      <div className="mod-shelf-top">
                        <b>{shelf.label}</b>
                        {shelf.hint && <small className={`tone-${shelf.tone}`}>{shelf.hint}</small>}
                      </div>
                      <div className="mod-shelf-bar" aria-hidden="true">
                        <span
                          className={`tone-${shelf.tone}`}
                          style={{ width: `${shelf.pct}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    {row.farmer ? (
                      <div className="mod-cell-stack">
                        <b>{row.farmer}</b>
                        {row.harvest_date && (
                          <small className="ks-mono">{row.harvest_date}</small>
                        )}
                      </div>
                    ) : (
                      <span className="mod-muted">—</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge tone={resolveStatusTone(row.status)} dot>
                      {tStatus(row.status)}
                    </StatusBadge>
                  </td>
                </tr>
              )
            })
          )}
        </DataTable>
      </Card>
    </div>
  )
}
