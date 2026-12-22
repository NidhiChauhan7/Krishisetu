import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  User,
  Sprout,
  Calendar,
  BadgeIndianRupee,
  Plus,
  RefreshCw,
  Check,
  Copy,
  PackageSearch,
  ShieldCheck,
} from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  CardHeader,
  DataTable,
  EmptyState,
  GradeBadge,
  Input,
  SearchInput,
  Select,
  SkeletonRows,
  StatusBadge,
  resolveStatusTone,
} from './ui'
import { useLanguage } from '../i18n/LanguageContext'

const INITIAL_FORM = {
  farmer_name: 'Ramesh Patil',
  contact: '+91 98765 43210',
  location: 'Nashik, Maharashtra',
  vegetable: 'Tomato',
  category: 'Vegetable',
  quantity_kg: 1000,
  harvest_date: '2026-12-20',
  quality: 'A',
  expected_price: 24,
}

const QUALITY_OPTIONS = [
  { value: 'A', label: 'Grade A — Export / Premium' },
  { value: 'B', label: 'Grade B — Standard Retail' },
  { value: 'C', label: 'Grade C — Processing / Bulk' },
]

function getTraceabilityStage(status) {
  const s = String(status || '').toLowerCase()
  if (s.includes('deliver')) return { label: 'Delivered · Closed loop', tone: 'success' }
  if (s.includes('transit')) return { label: 'In transit · Tracked', tone: 'primary' }
  if (s.includes('stored') || s.includes('warehouse')) {
    return { label: 'In storage · Tagged', tone: 'primary' }
  }
  return { label: 'Origin logged · Traceable', tone: 'success' }
}

export function FarmersView({ api }) {
  const { t, tStatus } = useLanguage()
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState(INITIAL_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [lastCreated, setLastCreated] = useState(null)
  const [copiedId, setCopiedId] = useState('')
  const [search, setSearch] = useState('')

  const loadBatches = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await api('/batches')
      setBatches(Array.isArray(data) ? data : [])
    } catch (err) {
      setLoadError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/batches. Confirm the FastAPI backend is running.'
          : err?.message || 'Failed to load batch history.'
      )
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => {
    loadBatches()
  }, [loadBatches])

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  function validate(values) {
    const errors = {}
    if (!String(values.farmer_name).trim()) errors.farmer_name = 'Farmer name is required.'
    if (!String(values.contact).trim()) errors.contact = 'Contact number is required.'
    if (!String(values.location).trim()) errors.location = 'Farm location is required.'
    if (!String(values.vegetable).trim()) errors.vegetable = 'Produce name is required.'
    if (!String(values.category).trim()) errors.category = 'Category is required.'
    if (!values.harvest_date) errors.harvest_date = 'Harvest date is required.'
    const qty = Number(values.quantity_kg)
    if (!Number.isFinite(qty) || qty <= 0) {
      errors.quantity_kg = 'Enter a quantity greater than 0 kg.'
    }
    const price = Number(values.expected_price)
    if (!Number.isFinite(price) || price <= 0) {
      errors.expected_price = 'Enter an expected price greater than ₹0/kg.'
    }
    if (!String(values.quality).trim()) errors.quality = 'Select a quality grade.'
    return errors
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitError('')
    setLastCreated(null)

    const errors = validate(form)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      const payload = {
        farmer_name: form.farmer_name.trim(),
        contact: form.contact.trim(),
        location: form.location.trim(),
        vegetable: form.vegetable.trim(),
        category: form.category.trim(),
        quantity_kg: Number(form.quantity_kg),
        harvest_date: form.harvest_date,
        quality: form.quality.trim().toUpperCase(),
        expected_price: Number(form.expected_price),
      }
      const created = await api('/batches', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      setLastCreated(created)
      await loadBatches()
    } catch (err) {
      setSubmitError(
        err?.message === 'Failed to fetch' || err instanceof TypeError
          ? 'Unable to reach /api/batches. Confirm the FastAPI backend is running.'
          : err?.message || 'Batch registration failed.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleCopyBatchId(batchId) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(batchId).catch(() => {})
    }
    setCopiedId(batchId)
    setTimeout(() => setCopiedId(''), 1800)
  }

  const visibleBatches = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return batches
    return batches.filter((b) =>
      [b.batch_id, b.vegetable, b.category, b.farmer, b.status, b.quality]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    )
  }, [batches, search])

  const totalVolumeKg = useMemo(
    () => batches.reduce((sum, b) => sum + (Number(b.quantity_kg) || 0), 0),
    [batches]
  )

  return (
    <div className="mod-root">
      <div className="page-heading">
        <div>
          <span className="ks-eyebrow">{t('farm.eyebrow')}</span>
          <h1>{t('farm.title')}</h1>
          <p>{t('farm.subtitle')}</p>
        </div>
        <div className="mod-head-stats">
          <div className="mod-mini-stat">
            <span>Batches</span>
            <strong>{batches.length}</strong>
          </div>
          <div className="mod-mini-stat">
            <span>Total Volume</span>
            <strong>{totalVolumeKg.toLocaleString()} kg</strong>
          </div>
        </div>
      </div>

      {lastCreated && (
        <div className="mod-success-panel" role="status">
          <div className="mod-success-main">
            <span className="mod-success-icon" aria-hidden="true">
              <Check size={17} />
            </span>
            <div>
              <b>Harvest batch registered successfully</b>
              <p>
                <span className="mod-batch-chip">{lastCreated.batch_id}</span> ·{' '}
                {lastCreated.vegetable} · {Number(lastCreated.quantity_kg).toLocaleString()} kg ·{' '}
                {lastCreated.farmer}
              </p>
            </div>
          </div>
          <div className="mod-success-actions">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleCopyBatchId(lastCreated.batch_id)}
            >
              {copiedId === lastCreated.batch_id ? (
                <>
                  <Check size={14} aria-hidden="true" /> Copied
                </>
              ) : (
                <>
                  <Copy size={14} aria-hidden="true" /> Copy ID
                </>
              )}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setLastCreated(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      <div className="mod-farmer-layout">
        {/* Structured 4-Step Harvest Form */}
        <Card as="form" padded className="mod-form-card" onSubmit={handleSubmit} noValidate>
          <CardHeader
            title={t('farm.newBatch')}
            subtitle="All fields persist directly to /api/batches"
          />

          {submitError && <AlertBanner variant="error">{submitError}</AlertBanner>}

          {/* Section 1: Farmer Information */}
          <fieldset className="mod-fieldset">
            <legend>
              <User size={14} aria-hidden="true" />
              <span>{t('farm.sec1')}</span>
            </legend>
            <div className="mod-field-grid">
              <Input
                label={t('farm.farmerName')}
                value={form.farmer_name}
                onChange={(e) => updateField('farmer_name', e.target.value)}
                placeholder="e.g. Ramesh Patil"
                error={fieldErrors.farmer_name}
                aria-invalid={Boolean(fieldErrors.farmer_name)}
                required
              />
              <Input
                label={t('farm.contact')}
                value={form.contact}
                onChange={(e) => updateField('contact', e.target.value)}
                placeholder="+91 98765 43210"
                error={fieldErrors.contact}
                aria-invalid={Boolean(fieldErrors.contact)}
                required
              />
              <Input
                label={t('farm.location')}
                wrapperClassName="mod-span-2"
                value={form.location}
                onChange={(e) => updateField('location', e.target.value)}
                placeholder="District, State"
                error={fieldErrors.location}
                aria-invalid={Boolean(fieldErrors.location)}
                required
              />
            </div>
          </fieldset>

          {/* Section 2: Produce Information */}
          <fieldset className="mod-fieldset">
            <legend>
              <Sprout size={14} aria-hidden="true" />
              <span>{t('farm.sec2')}</span>
            </legend>
            <div className="mod-field-grid">
              <Input
                label={t('farm.vegetable')}
                value={form.vegetable}
                onChange={(e) => updateField('vegetable', e.target.value)}
                placeholder="e.g. Tomato"
                error={fieldErrors.vegetable}
                aria-invalid={Boolean(fieldErrors.vegetable)}
                required
              />
              <Input
                label={t('farm.category')}
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                placeholder="e.g. Vegetable"
                error={fieldErrors.category}
                aria-invalid={Boolean(fieldErrors.category)}
                required
              />
            </div>
          </fieldset>

          {/* Section 3: Harvest Details */}
          <fieldset className="mod-fieldset">
            <legend>
              <Calendar size={14} aria-hidden="true" />
              <span>{t('farm.sec3')}</span>
            </legend>
            <div className="mod-field-grid">
              <Input
                label={t('farm.quantity')}
                type="number"
                min="1"
                step="any"
                value={form.quantity_kg}
                onChange={(e) => updateField('quantity_kg', e.target.value)}
                hint="Net harvested weight in kilograms"
                error={fieldErrors.quantity_kg}
                aria-invalid={Boolean(fieldErrors.quantity_kg)}
                required
              />
              <Input
                label={t('farm.harvestDate')}
                type="date"
                value={form.harvest_date}
                onChange={(e) => updateField('harvest_date', e.target.value)}
                error={fieldErrors.harvest_date}
                aria-invalid={Boolean(fieldErrors.harvest_date)}
                required
              />
            </div>
          </fieldset>

          {/* Section 4: Quality and Price Information */}
          <fieldset className="mod-fieldset">
            <legend>
              <BadgeIndianRupee size={14} aria-hidden="true" />
              <span>{t('farm.sec4')}</span>
            </legend>
            <div className="mod-field-grid">
              <Select
                label={t('farm.quality')}
                value={form.quality}
                onChange={(e) => updateField('quality', e.target.value)}
                error={fieldErrors.quality}
                aria-invalid={Boolean(fieldErrors.quality)}
                required
              >
                {QUALITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
              <Input
                label={t('farm.price')}
                type="number"
                min="1"
                step="any"
                value={form.expected_price}
                onChange={(e) => updateField('expected_price', e.target.value)}
                hint="Farm-gate reference rate"
                error={fieldErrors.expected_price}
                aria-invalid={Boolean(fieldErrors.expected_price)}
                required
              />
            </div>
          </fieldset>

          <div className="mod-form-actions">
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setForm(INITIAL_FORM)
                setFieldErrors({})
                setSubmitError('')
              }}
            >
              {t('farm.reset')}
            </Button>
            <Button variant="primary" type="submit" loading={submitting}>
              {!submitting && <Plus size={16} aria-hidden="true" />}
              {submitting ? 'Registering…' : t('farm.register')}
            </Button>
          </div>
        </Card>

        {/* Batch History Table */}
        <Card className="mod-table-card">
          <div className="mod-table-head">
            <div>
              <h3>{t('farm.history')}</h3>
              <p>
                {batches.length} registered batch{batches.length === 1 ? '' : 'es'} · Traceability
                statuses reflect recorded workflow stage
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadBatches}
              loading={loading}
              aria-label="Refresh batch history"
            >
              {!loading && <RefreshCw size={14} aria-hidden="true" />}
              Refresh
            </Button>
          </div>

          <div className="mod-table-controls">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('farm.searchHistory')}
              aria-label="Search batch history"
            />
            <span className="ks-table-count">
              {visibleBatches.length} shown
            </span>
          </div>

          {loadError && (
            <div style={{ padding: '14px 18px 0' }}>
              <AlertBanner variant="error">
                {loadError}
              </AlertBanner>
            </div>
          )}

          <DataTable
            headers={[
              'Batch ID',
              'Produce',
              'Farmer',
              'Quantity',
              'Quality',
              'Harvest Date',
              'Traceability',
            ]}
          >
            {loading ? (
              <SkeletonRows columns={7} rows={4} />
            ) : visibleBatches.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <EmptyState
                    icon={PackageSearch}
                    title={search ? 'No matching batches' : 'No harvest batches registered'}
                    description={
                      search
                        ? 'Adjust or clear your search term to view recorded batches.'
                        : 'Use the harvest registration form to create your first traceable batch.'
                    }
                    action={
                      search && (
                        <Button variant="secondary" size="sm" onClick={() => setSearch('')}>
                          Clear search
                        </Button>
                      )
                    }
                  />
                </td>
              </tr>
            ) : (
              visibleBatches.map((b) => {
                const trace = getTraceabilityStage(b.status)
                const isNew = lastCreated?.batch_id === b.batch_id
                return (
                  <tr key={b.batch_id} className={isNew ? 'mod-row-highlight' : ''}>
                    <td>
                      <span className="mod-batch-chip">{b.batch_id}</span>
                    </td>
                    <td>
                      <div className="mod-cell-stack">
                        <b>{b.vegetable}</b>
                        <small>{b.category || 'Produce'}</small>
                      </div>
                    </td>
                    <td>{b.farmer || '—'}</td>
                    <td className="ks-table-primary">
                      {Number(b.quantity_kg || 0).toLocaleString()} kg
                    </td>
                    <td>
                      <GradeBadge grade={b.quality} />
                    </td>
                    <td className="ks-mono" style={{ fontSize: '0.75rem' }}>
                      {b.harvest_date || '—'}
                    </td>
                    <td>
                      <div className="mod-cell-stack">
                        <StatusBadge tone={resolveStatusTone(b.status)} dot>
                          {tStatus(b.status)}
                        </StatusBadge>
                        <small className={`mod-trace-note tone-${trace.tone}`}>
                          <ShieldCheck size={11} aria-hidden="true" />
                          {trace.label}
                        </small>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </DataTable>
        </Card>
      </div>
    </div>
  )
}
