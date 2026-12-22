import React, { useEffect, useState } from 'react'
import { BrandLogo } from './ui'
import { useLanguage } from '../i18n/LanguageContext'

const SPLASH_TEXT = {
  en: {
    tagline: 'Agricultural Supply Intelligence',
    loading: 'Preparing your operations command center…',
    skip: 'Skip',
  },
  hi: {
    tagline: 'कृषि आपूर्ति बुद्धिमत्ता',
    loading: 'आपका संचालन कमांड सेंटर तैयार हो रहा है…',
    skip: 'छोड़ें',
  },
  mr: {
    tagline: 'कृषी पुरवठा विश्लेषण',
    loading: 'तुमचे कामकाज कमांड सेंटर तयार होत आहे…',
    skip: 'वगळा',
  },
}

export function BrandSplashLoader({ onComplete }) {
  const { language } = useLanguage()
  const [exiting, setExiting] = useState(false)
  const copy = SPLASH_TEXT[language] || SPLASH_TEXT.en

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 1550)
    const doneTimer = setTimeout(() => onComplete?.(), 2000)
    return () => {
      clearTimeout(exitTimer)
      clearTimeout(doneTimer)
    }
  }, [onComplete])

  function handleSkip() {
    setExiting(true)
    setTimeout(() => onComplete?.(), 220)
  }

  return (
    <div
      className={`ks-splash ${exiting ? 'is-exiting' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading KrishiSetu"
      onClick={handleSkip}
    >
      <div className="ks-splash-inner" onClick={(e) => e.stopPropagation()}>
        <div className="ks-splash-stage">
          <div className="ks-splash-ring" aria-hidden="true" />
          <div className="ks-splash-ring ks-splash-ring--inner" aria-hidden="true" />
          <div className="ks-splash-logo">
            <BrandLogo variant="splash" />
          </div>
        </div>

        <p className="ks-splash-tagline">{copy.tagline}</p>

        <div className="ks-splash-progress" aria-hidden="true">
          <span />
        </div>

        <small className="ks-splash-caption">{copy.loading}</small>
      </div>

      <button type="button" className="ks-splash-skip" onClick={handleSkip}>
        {copy.skip}
      </button>
    </div>
  )
}
