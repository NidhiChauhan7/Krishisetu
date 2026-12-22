import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  PackageSearch,
  Warehouse,
  Truck,
  Route,
  MapPin,
  ShoppingBag,
  Leaf,
  Recycle,
  Thermometer,
  AlertTriangle,
  LogOut,
  Menu,
  Search,
  Bell,
  X,
  Plus,
  ChevronDown,
  ChevronLeft,
  Calendar,
  Clock,
  FlaskConical,
  Globe,
  Check,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react'
import { BrandLogo, StatusBadge } from './ui'
import { useLanguage } from '../i18n/LanguageContext'
import { useTheme } from '../theme/ThemeContext'

const THEME_ICONS = {
  default: Sparkles,
  dark: Moon,
  light: Sun,
}

export const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      {
        label: 'Overview',
        icon: LayoutDashboard,
        keywords: ['dashboard', 'home', 'summary', 'kpi', 'metrics', 'waste'],
      },
    ],
  },
  {
    label: 'Farm Operations',
    items: [
      {
        label: 'Farmers',
        icon: Users,
        keywords: ['harvest', 'batch', 'produce', 'register', 'grower', 'tomato'],
      },
      {
        label: 'Inventory',
        icon: PackageSearch,
        keywords: ['stock', 'batches', 'shelf life', 'quantity', 'warehouse stock'],
      },
    ],
  },
  {
    label: 'Storage and Logistics',
    items: [
      {
        label: 'Warehouses',
        icon: Warehouse,
        keywords: ['facility', 'storage', 'capacity', 'map', 'coordinates', 'nashik', 'pune'],
      },
      {
        label: 'Vehicle Catalogue',
        icon: Truck,
        keywords: ['fleet', 'trucks', 'refrigerated', 'insulated', 'transport'],
      },
      {
        label: 'Route Intelligence',
        icon: Route,
        keywords: ['dispatch', 'scoring', 'recommendation', 'plan shipment', 'highway'],
      },
      {
        label: 'Shipments',
        icon: MapPin,
        keywords: ['tracking', 'delivery', 'transit', 'gps', 'orders'],
      },
    ],
  },
  {
    label: 'Distribution',
    items: [
      {
        label: 'Retailers',
        icon: ShoppingBag,
        keywords: ['market', 'sales', 'stores', 'surplus', 'bazaar'],
      },
      {
        label: 'NGO Redistribution',
        icon: Leaf,
        keywords: ['donation', 'relief', 'pantry', 'charity', 'food'],
      },
      {
        label: 'Composting',
        icon: Recycle,
        keywords: ['waste', 'organic', 'greencycle', 'collection'],
      },
    ],
  },
  {
    label: 'Monitoring and Intelligence',
    items: [
      {
        label: 'Storage Monitor',
        icon: Thermometer,
        keywords: ['temperature', 'humidity', 'esp32', 'dht22', 'sensors', 'telemetry'],
      },
      {
        label: 'Spoilage Risk',
        icon: AlertTriangle,
        keywords: ['freshness', 'quality', 'verification', 'alert', 'risk'],
      },
    ],
  },
]

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) =>
  group.items.map((item) => ({ ...item, group: group.label }))
)

// Primary horizontal pill links matching the template layout
const PRIMARY_NAV_LABELS = [
  'Overview',
  'Farmers',
  'Inventory',
  'Warehouses',
  'Route Intelligence',
  'Shipments',
]

const MORE_NAV_LABELS = [
  'Storage Monitor',
  'Vehicle Catalogue',
  'Retailers',
  'Spoilage Risk',
  'NGO Redistribution',
  'Composting',
]

const QUICK_ACTIONS = [
  { key: 'qa.registerBatch', target: 'Farmers', icon: Users },
  { key: 'qa.planRoute', target: 'Route Intelligence', icon: Route },
  { key: 'qa.trackShipments', target: 'Shipments', icon: MapPin },
  { key: 'qa.addVehicle', target: 'Vehicle Catalogue', icon: Truck },
  { key: 'qa.runSimulation', target: 'Storage Monitor', icon: Thermometer },
]

const NOTIFICATIONS = [
  {
    id: 'temp-alert',
    title: 'Storage temperature elevated',
    meta: 'Nashik Hub · 9.2°C',
    time: '12m',
    target: 'Storage Monitor',
    tone: 'warning',
    icon: Thermometer,
  },
  {
    id: 'spoilage-alert',
    title: 'Tomato batch requires verification',
    meta: 'Batch AG-260118-A4C · High risk',
    time: '28m',
    target: 'Spoilage Risk',
    tone: 'danger',
    icon: AlertTriangle,
  },
  {
    id: 'shipment-alert',
    title: 'Shipment status update',
    meta: 'SHP-84F2 · Pune route',
    time: '1h',
    target: 'Shipments',
    tone: 'primary',
    icon: Truck,
  },
]

function formatBrandDisplayName(name) {
  if (!name) return 'KrishiSetu User'
  return String(name).replace(/AgriChain/gi, 'KrishiSetu')
}

function getInitials(name) {
  const cleaned = formatBrandDisplayName(name)
  const parts = cleaned.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return (parts[0] || 'KS').slice(0, 2).toUpperCase()
}

export function AppShell({ page, setPage, session, onLogout, children }) {
  const { language, setLanguage, languages, t, tNav, tGroup } = useLanguage()
  const { theme, setTheme, themes } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [activeResultIdx, setActiveResultIdx] = useState(0)
  const [quickOpen, setQuickOpen] = useState(false)
  const [langOpen, setLangOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [now, setNow] = useState(() => new Date())

  const moreRef = useRef(null)
  const searchRef = useRef(null)
  const searchInputRef = useRef(null)
  const quickRef = useRef(null)
  const actionsRef = useRef(null)

  const currentLangObj = languages.find((l) => l.code === language) || languages[0]
  const CurrentThemeIcon = THEME_ICONS[theme] || Sparkles

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 30)
    }
  }, [searchOpen])

  useEffect(() => {
    function handleOutside(e) {
      if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false)
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false)
      if (quickRef.current && !quickRef.current.contains(e.target)) setQuickOpen(false)
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setLangOpen(false)
        setThemeOpen(false)
        setNotificationsOpen(false)
        setProfileOpen(false)
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') {
        setMoreOpen(false)
        setSearchOpen(false)
        setQuickOpen(false)
        setLangOpen(false)
        setThemeOpen(false)
        setNotificationsOpen(false)
        setProfileOpen(false)
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [])

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return ALL_NAV_ITEMS
    return ALL_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
    )
  }, [search])

  useEffect(() => {
    setActiveResultIdx(0)
  }, [search])

  const displayName = formatBrandDisplayName(session?.user?.name)
  const userRole = session?.user?.role || 'User'
  const userEmail = session?.user?.email || ''
  const initials = getInitials(displayName)
  const isAdmin = String(userRole).toLowerCase() === 'admin'
  const isMoreActive = MORE_NAV_LABELS.includes(page)

  function handleNavigate(targetPage) {
    setPage(targetPage)
    setMobileMenuOpen(false)
    setMoreOpen(false)
    setSearchOpen(false)
    setQuickOpen(false)
    setLangOpen(false)
    setThemeOpen(false)
    setNotificationsOpen(false)
    setProfileOpen(false)
    setSearch('')
  }

  function handleSearchKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveResultIdx((prev) => (matches.length ? (prev + 1) % matches.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveResultIdx((prev) =>
        matches.length ? (prev - 1 + matches.length) % matches.length : 0
      )
    } else if (e.key === 'Enter' && matches[activeResultIdx]) {
      e.preventDefault()
      handleNavigate(matches[activeResultIdx].label)
    }
  }

  const dateLabel = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  const timeLabel = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="ag-shell">
      {/* Top Horizontal Frosted Glass Navigation Bar */}
      <header className="ag-topbar">
        <div className="ag-topbar-inner">
          {/* Left: Brand Logo */}
          <div className="ag-brand-cluster">
            <button
              type="button"
              className="ag-brand-btn"
              onClick={() => handleNavigate('Overview')}
              aria-label="KrishiSetu Overview"
            >
              <BrandLogo variant="sidebar" />
            </button>
          </div>

          {/* Center: Search icon + Horizontal Nav Pills + Glowing + Button */}
          <div className="ag-nav-cluster">
            <div className="ag-search-anchor" ref={searchRef}>
              <button
                type="button"
                className={`ag-glass-icon ${searchOpen ? 'is-open' : ''}`}
                onClick={() => {
                  setSearchOpen((p) => !p)
                  setMoreOpen(false)
                  setQuickOpen(false)
                  setNotificationsOpen(false)
                  setProfileOpen(false)
                }}
                aria-label="Global module search"
                aria-expanded={searchOpen}
                title="Search modules"
              >
                <Search size={16} />
              </button>

              {searchOpen && (
                <div className="ag-popover ag-search-popover" role="dialog" aria-label="Search KrishiSetu modules">
                  <div className="ag-search-input-row">
                    <Search size={15} aria-hidden="true" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onKeyDown={handleSearchKeyDown}
                      placeholder={t('app.searchPlaceholder')}
                      aria-label="Search modules"
                    />
                    {search && (
                      <button
                        type="button"
                        className="ag-search-clear"
                        onClick={() => setSearch('')}
                        aria-label="Clear search"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                  <div className="ag-popover-list" role="listbox">
                    {matches.length > 0 ? (
                      matches.map((item, idx) => {
                        const ItemIcon = item.icon
                        return (
                          <button
                            type="button"
                            key={item.label}
                            role="option"
                            aria-selected={idx === activeResultIdx}
                            className={`ag-popover-item ${idx === activeResultIdx ? 'highlighted' : ''}`}
                            onMouseEnter={() => setActiveResultIdx(idx)}
                            onClick={() => handleNavigate(item.label)}
                          >
                            <ItemIcon size={15} aria-hidden="true" />
                            <span>{tNav(item.label)}</span>
                            <small>{tGroup(item.group)}</small>
                          </button>
                        )
                      })
                    ) : (
                      <div className="ag-popover-empty">
                        {t('app.noMatches')} &ldquo;{search}&rdquo;
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="ag-topbar-divider" aria-hidden="true" />

            <nav className="ag-pill-nav" aria-label="Primary navigation">
              {PRIMARY_NAV_LABELS.map((label) => {
                const isActive = page === label
                return (
                  <button
                    type="button"
                    key={label}
                    className={`ag-nav-pill ${isActive ? 'active' : ''}`}
                    onClick={() => handleNavigate(label)}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {label === 'Overview' ? tNav('Dashboard') : tNav(label)}
                  </button>
                )
              })}

              <div className="ag-more-anchor" ref={moreRef}>
                <button
                  type="button"
                  className={`ag-nav-pill ag-more-pill ${isMoreActive ? 'active' : ''}`}
                  onClick={() => {
                    setMoreOpen((p) => !p)
                    setQuickOpen(false)
                    setSearchOpen(false)
                    setLangOpen(false)
                    setNotificationsOpen(false)
                    setProfileOpen(false)
                  }}
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                >
                  <span>{isMoreActive ? tNav(page) : t('app.more')}</span>
                  <ChevronDown size={13} className={moreOpen ? 'rotated' : ''} aria-hidden="true" />
                </button>

                {moreOpen && (
                  <div className="ag-popover ag-more-popover" role="menu">
                    <div className="ag-popover-head">{t('app.opsMonitoring')}</div>
                    {MORE_NAV_LABELS.map((label) => {
                      const entry = ALL_NAV_ITEMS.find((it) => it.label === label)
                      const Icon = entry?.icon || LayoutDashboard
                      return (
                        <button
                          type="button"
                          key={label}
                          role="menuitem"
                          className={`ag-popover-item ${page === label ? 'active' : ''}`}
                          onClick={() => handleNavigate(label)}
                        >
                          <Icon size={15} aria-hidden="true" />
                          <span>{tNav(label)}</span>
                          <small>{tGroup(entry?.group)}</small>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* Glowing Quick Action '+' Button matching the template */}
            <div className="ag-quick-anchor" ref={quickRef}>
              <button
                type="button"
                className="ag-plus-btn"
                onClick={() => {
                  setQuickOpen((p) => !p)
                  setMoreOpen(false)
                  setSearchOpen(false)
                  setLangOpen(false)
                  setNotificationsOpen(false)
                  setProfileOpen(false)
                }}
                aria-label={t('app.quickActions')}
                aria-expanded={quickOpen}
                title={t('app.quickActions')}
              >
                <Plus size={18} strokeWidth={2.4} />
              </button>

              {quickOpen && (
                <div className="ag-popover ag-quick-popover" role="menu">
                  <div className="ag-popover-head">{t('app.quickActions')}</div>
                  {QUICK_ACTIONS.map((action) => {
                    const Icon = action.icon
                    return (
                      <button
                        type="button"
                        key={action.key}
                        role="menuitem"
                        className="ag-popover-item"
                        onClick={() => handleNavigate(action.target)}
                      >
                        <Icon size={15} aria-hidden="true" />
                        <span>{t(action.key)}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Theme Switcher, Language Switcher, Notifications, User Profile, Mobile Drawer Toggle */}
          <div className="ag-right-cluster" ref={actionsRef}>
            <div className="ag-theme-anchor">
              <button
                type="button"
                className="ag-glass-icon"
                onClick={() => {
                  setThemeOpen((p) => !p)
                  setLangOpen(false)
                  setNotificationsOpen(false)
                  setProfileOpen(false)
                  setMoreOpen(false)
                  setQuickOpen(false)
                  setSearchOpen(false)
                }}
                aria-label={t('app.theme')}
                aria-expanded={themeOpen}
                title={t('app.theme')}
              >
                <CurrentThemeIcon size={16} aria-hidden="true" />
              </button>

              {themeOpen && (
                <div className="ag-popover ag-theme-popover" role="menu" aria-label={t('app.theme')}>
                  <div className="ag-popover-head">{t('app.theme')}</div>
                  {themes.map((item) => {
                    const Icon = THEME_ICONS[item.code] || Sparkles
                    const isActive = theme === item.code
                    return (
                      <button
                        type="button"
                        key={item.code}
                        role="menuitemradio"
                        aria-checked={isActive}
                        className={`ag-theme-option ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          setTheme(item.code)
                          setThemeOpen(false)
                        }}
                      >
                        <span className="ag-theme-swatch" aria-hidden="true">
                          {item.swatch.map((hex) => (
                            <i key={hex} style={{ backgroundColor: hex }} />
                          ))}
                        </span>
                        <span className="ag-theme-copy">
                          <b>{t(item.labelKey, item.fallbackLabel)}</b>
                          <small>{t(item.descKey, item.fallbackDesc)}</small>
                        </span>
                        {isActive ? (
                          <Check size={14} className="ag-theme-check" aria-hidden="true" />
                        ) : (
                          <Icon size={13} style={{ opacity: 0.6 }} aria-hidden="true" />
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="ag-lang-anchor">
              <button
                type="button"
                className="ag-lang-trigger"
                onClick={() => {
                  setLangOpen((p) => !p)
                  setThemeOpen(false)
                  setNotificationsOpen(false)
                  setProfileOpen(false)
                  setMoreOpen(false)
                  setQuickOpen(false)
                  setSearchOpen(false)
                }}
                aria-label={t('app.language')}
                aria-expanded={langOpen}
                title={t('app.language')}
              >
                <Globe size={14} aria-hidden="true" />
                <span>{currentLangObj.shortCode}</span>
                <ChevronDown size={12} aria-hidden="true" />
              </button>

              {langOpen && (
                <div className="ag-popover ag-lang-popover" role="menu" aria-label={t('app.language')}>
                  <div className="ag-popover-head">{t('app.language')}</div>
                  {languages.map((item) => (
                    <button
                      type="button"
                      key={item.code}
                      role="menuitemradio"
                      aria-checked={language === item.code}
                      className={`ag-popover-item ${language === item.code ? 'active' : ''}`}
                      onClick={() => {
                        setLanguage(item.code)
                        setLangOpen(false)
                      }}
                    >
                      <span className="ag-lang-code" style={{ height: 22, minWidth: 26, fontSize: '0.65rem' }}>
                        {item.shortCode}
                      </span>
                      <span>{item.nativeName}</span>
                      {language === item.code && <Check size={14} style={{ marginLeft: 'auto' }} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="ag-glass-icon"
              onClick={() => {
                setNotificationsOpen((p) => !p)
                setLangOpen(false)
                setProfileOpen(false)
                setMoreOpen(false)
                setQuickOpen(false)
                setSearchOpen(false)
              }}
              aria-label={t('app.notifications')}
              aria-expanded={notificationsOpen}
              title={t('app.notifications')}
            >
              <Bell size={16} />
              <span className="ag-notif-dot" aria-hidden="true" />
            </button>

            {notificationsOpen && (
              <div className="ag-popover ag-notif-popover" role="menu" aria-label={t('app.notifications')}>
                <div className="ag-popover-head ag-popover-head--row">
                  <span>{t('app.notifications')}</span>
                  <StatusBadge tone="secondary">
                    {NOTIFICATIONS.length} {t('app.active')}
                  </StatusBadge>
                </div>
                {NOTIFICATIONS.map((item) => {
                  const AlertIcon = item.icon
                  return (
                    <button
                      type="button"
                      key={item.id}
                      className="notification-item"
                      role="menuitem"
                      onClick={() => handleNavigate(item.target)}
                    >
                      <span className={`notification-item-icon tone-${item.tone}`}>
                        <AlertIcon size={14} aria-hidden="true" />
                      </span>
                      <span className="notification-item-body">
                        <b>{item.title}</b>
                        <small>{item.meta}</small>
                      </span>
                      <span className="notification-item-time">{item.time}</span>
                    </button>
                  )
                })}
              </div>
            )}

            <span className="ag-topbar-divider ag-hide-mobile" aria-hidden="true" />

            <button
              type="button"
              className="ag-profile-trigger"
              onClick={() => {
                setProfileOpen((p) => !p)
                setNotificationsOpen(false)
                setMoreOpen(false)
                setQuickOpen(false)
                setSearchOpen(false)
              }}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              aria-label="User profile menu"
            >
              <div className="ag-avatar" aria-hidden="true">
                {initials}
              </div>
              <div className="ag-profile-text">
                <b>{displayName}</b>
                <small>{userRole}</small>
              </div>
              <ChevronDown
                size={14}
                className={`ag-profile-chev ${profileOpen ? 'rotated' : ''}`}
                aria-hidden="true"
              />
            </button>

            {profileOpen && (
              <div className="ag-popover ag-profile-popover" role="menu">
                <div className="profile-popover-head">
                  <b>{displayName}</b>
                  {userEmail && <span>{userEmail}</span>}
                  <div className="profile-popover-badges">
                    <StatusBadge tone={isAdmin ? 'primary' : 'secondary'}>
                      {userRole}
                    </StatusBadge>
                    <StatusBadge tone="warning">Demo mode</StatusBadge>
                  </div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className="ag-popover-item"
                  onClick={() => handleNavigate('Overview')}
                >
                  <LayoutDashboard size={15} aria-hidden="true" />
                  <span>{t('app.overviewDashboard')}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="ag-popover-item"
                  onClick={() => handleNavigate('Route Intelligence')}
                >
                  <Route size={15} aria-hidden="true" />
                  <span>{tNav('Route Intelligence')}</span>
                </button>
                <div className="profile-popover-sep" />
                <button
                  type="button"
                  role="menuitem"
                  className="ag-popover-item ag-logout-item"
                  onClick={onLogout}
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>{t('app.signOut')}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              className="ag-glass-icon ag-mobile-toggle"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Glass Drawer */}
      {mobileMenuOpen && (
        <div className="ag-mobile-overlay" onMouseDown={() => setMobileMenuOpen(false)}>
          <div className="ag-mobile-drawer" onMouseDown={(e) => e.stopPropagation()}>
            <div className="ag-mobile-drawer-head">
              <BrandLogo variant="sidebar" />
              <button
                type="button"
                className="ag-glass-icon"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={18} />
              </button>
            </div>
            <div className="ag-theme-mobile-row" role="group" aria-label={t('app.theme')}>
              {themes.map((item) => {
                const Icon = THEME_ICONS[item.code] || Sparkles
                return (
                  <button
                    type="button"
                    key={item.code}
                    className={`ag-theme-mobile-btn ${theme === item.code ? 'active' : ''}`}
                    onClick={() => setTheme(item.code)}
                  >
                    <Icon size={13} aria-hidden="true" />
                    <span>{t(item.labelKey, item.fallbackLabel)}</span>
                  </button>
                )
              })}
            </div>
            <div className="ag-lang-mobile-row" role="group" aria-label={t('app.language')}>
              {languages.map((item) => (
                <button
                  type="button"
                  key={item.code}
                  className={`ag-lang-mobile-btn ${language === item.code ? 'active' : ''}`}
                  onClick={() => setLanguage(item.code)}
                >
                  {item.nativeName}
                </button>
              ))}
            </div>
            <div className="ag-mobile-groups">
              {NAV_GROUPS.map((group) => (
                <div className="ag-mobile-group" key={group.label}>
                  <div className="ag-mobile-group-label">{tGroup(group.label)}</div>
                  {group.items.map(({ label, icon: Icon }) => (
                    <button
                      type="button"
                      key={label}
                      className={`ag-popover-item ${page === label ? 'active' : ''}`}
                      onClick={() => handleNavigate(label)}
                    >
                      <Icon size={16} aria-hidden="true" />
                      <span>{tNav(label)}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <button
              type="button"
              className="ag-popover-item ag-logout-item ag-mobile-logout"
              onClick={onLogout}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>{t('app.signOut')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="ag-main">
        {/* Template Hero Context Strip */}
        <div className="ag-context-bar">
          <div className="ag-context-left">
            {page !== 'Overview' && (
              <button
                type="button"
                className="ag-back-btn"
                onClick={() => handleNavigate('Overview')}
                aria-label={t('app.backToOverview')}
                title={t('app.backToOverview')}
              >
                <ChevronLeft size={17} />
              </button>
            )}
            <div className="ag-context-copy">
              <div className="ag-context-title-row">
                <span className="ag-context-title">
                  {page === 'Overview' ? t('app.commandTitle') : tNav(page)}
                </span>
                <span className="ag-context-coords">
                  <span>19.9975° N</span>
                  <span>73.7898° E</span>
                </span>
              </div>
              <div className="ag-context-meta">
                <span>
                  <MapPin size={12} aria-hidden="true" /> {t('app.corridor')}
                </span>
                <span className="ag-meta-sep" aria-hidden="true">|</span>
                <span>
                  <Calendar size={12} aria-hidden="true" /> {dateLabel}
                </span>
                <span className="ag-meta-sep" aria-hidden="true">|</span>
                <span>
                  <Clock size={12} aria-hidden="true" /> {timeLabel}
                </span>
              </div>
            </div>
          </div>

          <span className="ag-mode-pill">
            <FlaskConical size={12} aria-hidden="true" />
            {t('app.demoMode')}
          </span>
        </div>

        <div className="page">{children}</div>

        <footer className="ag-footer">
          <div className="ag-footer-brand">
            <BrandLogo variant="footer" />
            <div className="ag-footer-copy">
              <b>KrishiSetu</b>
              <small>Agricultural Supply Intelligence</small>
            </div>
          </div>
          <div className="ag-footer-meta">
            <span>{t('app.corridor')}</span>
            <span aria-hidden="true">·</span>
            <span>{t('app.demoMode')}</span>
          </div>
        </footer>
      </main>
    </div>
  )
}
