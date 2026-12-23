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
  Globe,
} from 'lucide-react'
import { AlertBanner, BrandLogo, Button, Input, StatusBadge } from './ui'
import { useTheme } from '../theme/ThemeContext'
import { useLanguage } from '../i18n/LanguageContext'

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
    roleKey: 'login.adminRole',
    badgeTone: 'primary',
    labelKey: 'login.adminLabel',
    email: 'admin@agrichain.demo',
    password: 'admin123',
  },
  {
    roleKey: 'login.farmerRole',
    badgeTone: 'secondary',
    labelKey: 'login.farmerLabel',
    email: 'farmer@agrichain.demo',
    password: 'farmer123',
  },
]

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginView({ api, onLogin }) {
  const { theme, setTheme, themes } = useTheme()
  const { language, setLanguage, languages, t } = useLanguage()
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
      errors.email = t('login.emailRequired')
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errors.email = t('login.emailInvalid')
    }
    if (!nextPassword) {
      errors.password = t('login.passwordRequired')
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
        setError(t('login.apiError'))
      } else {
        setError(message || t('login.invalidCreds'))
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
      <div className="login-top-controls">
        <div className="login-theme-switcher" role="group" aria-label={t('app.language')}>
          <span className="login-lang-icon" aria-hidden="true">
            <Globe size={13} />
          </span>
          {languages.map((item) => (
            <button
              type="button"
              key={item.code}
              className={`login-theme-btn ${language === item.code ? 'active' : ''}`}
              onClick={() => setLanguage(item.code)}
              aria-pressed={language === item.code}
              title={item.englishName}
            >
              <span>{item.nativeName}</span>
            </button>
          ))}
        </div>

        <div className="login-theme-switcher" role="group" aria-label={t('app.theme')}>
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
                <span>{t(item.labelKey, item.fallbackLabel)}</span>
              </button>
            )
          })}
        </div>
      </div>
      <section
        className={`login-panel-brand ${heroImageSrc ? 'has-hero-image' : ''}`.trim()}
        style={heroImageSrc ? { backgroundImage: `url(${heroImageSrc})` } : undefined}
        aria-label="KrishiSetu platform overview"
      >
        <div className="login-brand-scrim" />

        <div className="login-brand-inner">
          <div className="login-brand-top">
            <BrandLogo variant="login" forceDarkSurface subtitle={t('login.brandSubtitle')} showSubtitle />
            <span className="login-corridor-tag">
              <MapPin size={13} aria-hidden="true" />
              {t('login.corridor')}
            </span>
          </div>

          <div className="login-brand-content">
            <span className="login-eyebrow">{t('login.eyebrow')}</span>
            <h1 className="login-tagline">{t('login.tagline')}</h1>
            <p className="login-description">{t('login.description')}</p>

            <div className="login-pillars">
              <div className="login-pillar">
                <Sprout size={16} aria-hidden="true" />
                <div>
                  <strong>{t('login.pillar1Title')}</strong>
                  <span>{t('login.pillar1Desc')}</span>
                </div>
              </div>
              <div className="login-pillar">
                <Warehouse size={16} aria-hidden="true" />
                <div>
                  <strong>{t('login.pillar2Title')}</strong>
                  <span>{t('login.pillar2Desc')}</span>
                </div>
              </div>
              <div className="login-pillar">
                <Route size={16} aria-hidden="true" />
                <div>
                  <strong>{t('login.pillar3Title')}</strong>
                  <span>{t('login.pillar3Desc')}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="login-brand-footer">
            <span>{t('login.footerSuite')}</span>
            <span className="login-footer-sep" aria-hidden="true">·</span>
            <span>{t('login.footerAuth')}</span>
          </div>
        </div>
      </section>

      <section className="login-panel-form">
        <div className="login-mobile-brand">
          <BrandLogo variant="login" />
          <StatusBadge tone="warning" dot>
            {t('login.mobileDemoBadge')}
          </StatusBadge>
        </div>

        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <div className="login-env-bar">
            <span className="login-env-pill">
              <FlaskConical size={13} aria-hidden="true" />
              {t('login.envPill')}
            </span>
            {activeAccount && (
              <StatusBadge tone={activeAccount.badgeTone}>
                {t(activeAccount.roleKey)}
              </StatusBadge>
            )}
          </div>

          <div className="login-card-head">
            <span className="ks-eyebrow">{t('login.formEyebrow')}</span>
            <h2>{t('login.formTitle')}</h2>
            <p>{t('login.formSubtitle')}</p>
          </div>

          {error && <AlertBanner variant="error">{error}</AlertBanner>}

          <Input
            label={t('login.emailLabel')}
            name="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }))
              if (error) setError('')
            }}
            type="email"
            placeholder={t('login.emailPlaceholder')}
            autoComplete="username"
            aria-invalid={Boolean(fieldErrors.email)}
            error={fieldErrors.email}
            required
          />

          <div className="ks-field">
            <span className="ks-field-label">{t('login.passwordLabel')}</span>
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
                placeholder={t('login.passwordPlaceholder')}
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                required
              />
              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && (
              <span className="ks-field-error">{fieldErrors.password}</span>
            )}
          </div>

          <Button variant="primary" size="lg" block type="submit" loading={submitting}>
            {submitting ? t('login.signingIn') : t('login.signIn')}
            {!submitting && <ChevronRight size={16} aria-hidden="true" />}
          </Button>

          <div className="demo-accounts-panel">
            <div className="demo-accounts-head">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>{t('login.demoHead')}</span>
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
                        <b>{t(acct.labelKey)}</b>
                        <StatusBadge tone={acct.badgeTone}>{t(acct.roleKey)}</StatusBadge>
                      </div>
                      <span className="demo-account-creds">
                        {acct.email} · {acct.password}
                      </span>
                    </div>
                    <Button
                      variant={isSelected ? 'primary' : 'secondary'}
                      size="sm"
                      onClick={() => applyDemoAccount(acct)}
                      aria-label={`${t(acct.labelKey)}`}
                    >
                      {isSelected ? t('login.filled') : t('login.use')}
                    </Button>
                  </div>
                )
              })}
            </div>
            <p className="demo-accounts-note">
              {t('login.demoNotePrefix')} (<code>/api/auth/login</code>).
            </p>
          </div>
        </form>
      </section>
    </div>
  )
}
