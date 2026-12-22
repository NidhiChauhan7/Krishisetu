import React, { useState } from 'react'
import {
  ChevronRight,
  Eye,
  EyeOff,
  MapPin,
  ShieldCheck,
  Sprout,
  Warehouse,
  Route,
  FlaskConical,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react'
import { AlertBanner, BrandLogo, Button, Input, StatusBadge } from './ui'
import { useTheme } from '../theme/ThemeContext'

const LOGIN_THEME_ICONS = {
  default: Sparkles,
  dark: Moon,
  light: Sun,
}

/**
 * Optional real agricultural/logistics background image.
 * Place an uploaded photo at: frontend/src/assets/login-hero.{png,jpg,jpeg,webp}
 * Zero 404 requests when absent.
 */
const heroModules = import.meta.glob(
  '/src/assets/login-hero.{png,jpg,jpeg,webp}',
  { eager: true, import: 'default' }
)
const heroImageSrc = Object.values(heroModules)[0] || null

const DEMO_ACCOUNTS = [
  {
    role: 'Admin',
    badgeTone: 'primary',
    label: 'Operations Admin',
    email: 'admin@agrichain.demo',
    password: 'admin123',
    note: 'Full operations workspace',
  },
  {
    role: 'Demo Farmer',
    badgeTone: 'secondary',
    label: 'Farmer Account',
    email: 'farmer@agrichain.demo',
    password: 'farmer123',
    note: 'Seeded demo farmer profile',
  },
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginView({ api, onLogin }) {
  const { theme, setTheme, themes } = useTheme()
  const [email, setEmail] = useState('admin@agrichain.demo')
  const [password, setPassword] = useState('admin123')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function validate(nextEmail, nextPassword) {
    const errors = {}
    const trimmedEmail = nextEmail.trim()
    if (!trimmedEmail) {
      errors.email = 'Email address is required.'
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.'
    }
    if (!nextPassword) {
      errors.password = 'Password is required.'
    }
    return errors
  }

  function applyDemoAccount(account) {
    setEmail(account.email)
    setPassword(account.password)
    setFieldErrors({})
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const errors = validate(email, password)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      const session = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      })
      onLogin(session)
    } catch (err) {
      const message = err?.message || ''
      if (message === 'Failed to fetch' || err instanceof TypeError) {
        setError(
          'Unable to reach the KrishiSetu API at localhost:8000. Start the FastAPI backend and try again.'
        )
      } else {
        setError(message || 'Invalid email or password.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const activeAccount = DEMO_ACCOUNTS.find(
    (acct) => acct.email.toLowerCase() === email.trim().toLowerCase()
  )

  return (
    <div className="login-page">
      <div className="login-theme-switcher" role="group" aria-label="Theme mode">
        {themes.map((item) => {
          const Icon = LOGIN_THEME_ICONS[item.code] || Sparkles
          return (
            <button
              type="button"
              key={item.code}
              className={`login-theme-btn ${theme === item.code ? 'active' : ''}`}
              onClick={() => setTheme(item.code)}
              aria-pressed={theme === item.code}
            >
              <Icon size={12} aria-hidden="true" />
              <span>{item.fallbackLabel}</span>
            </button>
          )
        })}
      </div>
      <section
        className={`login-panel-brand ${heroImageSrc ? 'has-hero-image' : ''}`.trim()}
        style={heroImageSrc ? { backgroundImage: `url(${heroImageSrc})` } : undefined}
        aria-label="KrishiSetu platform overview"
      >
        <div className="login-brand-scrim" />

        <div className="login-brand-inner">
          <div className="login-brand-top">
            <BrandLogo variant="login" forceDarkSurface subtitle="Supply Intelligence" showSubtitle />
            <span className="login-corridor-tag">
              <MapPin size={13} aria-hidden="true" />
              Nashik–Pune Corridor
            </span>
          </div>

          <div className="login-brand-content">
            <span className="login-eyebrow">Enterprise Agricultural Operations</span>
            <h1 className="login-tagline">
              Coordinated post-harvest logistics from farm gate to market.
            </h1>
            <p className="login-description">
              Manage harvest traceability, cold-storage telemetry, route-adaptive vehicle dispatch,
              and surplus redistribution inside a single operational console.
            </p>

            <div className="login-pillars">
              <div className="login-pillar">
                <Sprout size={16} aria-hidden="true" />
                <div>
                  <strong>Batch Traceability</strong>
                  <span>Farm-level produce &amp; grade tracking</span>
                </div>
              </div>
              <div className="login-pillar">
                <Warehouse size={16} aria-hidden="true" />
                <div>
                  <strong>Cold-Chain Storage</strong>
                  <span>Facility capacity &amp; sensor monitoring</span>
                </div>
              </div>
              <div className="login-pillar">
                <Route size={16} aria-hidden="true" />
                <div>
                  <strong>Route Intelligence</strong>
                  <span>Adaptive transport scoring &amp; dispatch</span>
                </div>
              </div>
            </div>
          </div>

          <div className="login-brand-footer">
            <span>KrishiSetu Operations Suite</span>
            <span className="login-footer-sep" aria-hidden="true">·</span>
            <span>Authenticated via FastAPI</span>
          </div>
        </div>
      </section>

      <section className="login-panel-form">
        <div className="login-mobile-brand">
          <BrandLogo variant="login" />
          <StatusBadge tone="warning" dot>
            Demo · Synthetic Mode
          </StatusBadge>
        </div>

        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <div className="login-env-bar">
            <span className="login-env-pill">
              <FlaskConical size={13} aria-hidden="true" />
              Demo Environment · Synthetic Data
            </span>
            {activeAccount && (
              <StatusBadge tone={activeAccount.badgeTone}>
                {activeAccount.role}
              </StatusBadge>
            )}
          </div>

          <div className="login-card-head">
            <span className="ks-eyebrow">Workspace Sign In</span>
            <h2>Sign in to KrishiSetu</h2>
            <p>Authenticate with your registered operator or demo account.</p>
          </div>

          {error && <AlertBanner variant="error">{error}</AlertBanner>}

          <Input
            label="Email address"
            name="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }))
              if (error) setError('')
            }}
            type="email"
            placeholder="name@agrichain.demo"
            autoComplete="username"
            aria-invalid={Boolean(fieldErrors.email)}
            error={fieldErrors.email}
            required
          />

          <div className="ks-field">
            <span className="ks-field-label">Password</span>
            <div className="login-password-wrap">
              <input
                name="password"
                className={`ks-input ${fieldErrors.password ? 'ks-input--error' : ''}`.trim()}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }))
                  }
                  if (error) setError('')
                }}
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="ks-field-error">{fieldErrors.password}</span>
            )}
          </div>

          <Button variant="primary" size="lg" block type="submit" loading={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
            {!submitting && <ChevronRight size={16} aria-hidden="true" />}
          </Button>

          <div className="demo-accounts-panel">
            <div className="demo-accounts-head">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Demo &amp; Admin Credentials</span>
            </div>
            <div className="demo-accounts-list">
              {DEMO_ACCOUNTS.map((acct) => {
                const isSelected =
                  email.trim().toLowerCase() === acct.email.toLowerCase()
                return (
                  <div
                    key={acct.email}
                    className={`demo-account-row ${isSelected ? 'selected' : ''}`.trim()}
                  >
                    <div className="demo-account-info">
                      <div className="demo-account-title">
                        <b>{acct.label}</b>
                        <StatusBadge tone={acct.badgeTone}>{acct.role}</StatusBadge>
                      </div>
                      <span className="demo-account-creds">
                        {acct.email} · {acct.password}
                      </span>
                    </div>
                    <Button
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => applyDemoAccount(acct)}
                      aria-label={`Fill ${acct.label} credentials`}
                    >
                      {isSelected ? 'Filled' : 'Use'}
                    </Button>
                  </div>
                )
              })}
            </div>
            <p className="demo-accounts-note">
              Credentials are verified directly against the FastAPI backend (
              <code>/api/auth/login</code>).
            </p>
          </div>
        </form>
      </section>
    </div>
  )
}
