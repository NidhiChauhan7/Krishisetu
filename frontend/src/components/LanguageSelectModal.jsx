import React, { useEffect } from 'react'
import { Check, Globe, ChevronRight } from 'lucide-react'
import { BrandLogo, Button } from './ui'
import { useLanguage } from '../i18n/LanguageContext'

export function LanguageSelectModal({ onConfirm }) {
  const { language, setLanguage, languages, t } = useLanguage()

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'Enter') onConfirm?.(language)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [language, onConfirm])

  return (
    <div
      className="ks-modal-backdrop ag-lang-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lang-modal-title"
    >
      <div className="ks-modal ag-lang-modal">
        <div className="ag-lang-head">
          <BrandLogo variant="sidebar" />
          <span className="ag-lang-icon" aria-hidden="true">
            <Globe size={18} />
          </span>
        </div>

        <span className="ks-eyebrow">{t('lang.eyebrow')}</span>
        <h2 id="lang-modal-title" className="ag-lang-title">
          {t('lang.title')}
        </h2>
        <p className="ag-lang-subtitle">{t('lang.subtitle')}</p>

        <div className="ag-lang-grid" role="radiogroup" aria-label={t('app.language')}>
          {languages.map((item) => {
            const isSelected = language === item.code
            return (
              <button
                type="button"
                key={item.code}
                role="radio"
                aria-checked={isSelected}
                className={`ag-lang-option ${isSelected ? 'selected' : ''}`}
                onClick={() => setLanguage(item.code)}
              >
                <div className="ag-lang-option-top">
                  <span className="ag-lang-code">{item.shortCode}</span>
                  {isSelected && (
                    <span className="ag-lang-check" aria-hidden="true">
                      <Check size={14} />
                    </span>
                  )}
                </div>
                <strong className="ag-lang-native">{item.nativeName}</strong>
                <span className="ag-lang-english">{item.englishName}</span>
                <small className="ag-lang-note">{item.regionNote}</small>
              </button>
            )
          })}
        </div>

        <Button
          variant="primary"
          size="lg"
          block
          onClick={() => onConfirm?.(language)}
        >
          {t('lang.continue')} <ChevronRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
