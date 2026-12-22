import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export const THEME_STORAGE_KEY = 'krishisetu-theme'

export const THEMES = [
  {
    code: 'default',
    labelKey: 'theme.default',
    fallbackLabel: 'Default',
    descKey: 'theme.defaultDesc',
    fallbackDesc: 'Glass emerald backdrop',
    swatch: ['#163C24', '#B5DF4F', '#E4A843'],
  },
  {
    code: 'dark',
    labelKey: 'theme.dark',
    fallbackLabel: 'Dark',
    descKey: 'theme.darkDesc',
    fallbackDesc: 'Deep obsidian night mode',
    swatch: ['#0B1410', '#1B2D24', '#6EE79A'],
  },
  {
    code: 'light',
    labelKey: 'theme.light',
    fallbackLabel: 'Light',
    descKey: 'theme.lightDesc',
    fallbackDesc: 'Warm cream enterprise',
    swatch: ['#F5F3EA', '#FFFFFF', '#1F5D45'],
  },
]

const VALID_CODES = new Set(THEMES.map((t) => t.code))

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY)
      return saved && VALID_CODES.has(saved) ? saved : 'default'
    } catch {
      return 'default'
    }
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document.documentElement.style.colorScheme = theme === 'light' ? 'light' : 'dark'
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // ignore storage errors
    }
  }, [theme])

  const setTheme = useCallback((code) => {
    if (VALID_CODES.has(code)) setThemeState(code)
  }, [])

  const value = useMemo(
    () => ({ theme, setTheme, themes: THEMES }),
    [theme, setTheme]
  )

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return ctx
}
