import React, { useState } from 'react'
import { useTheme } from '../../theme/ThemeContext'
import logoTransparentPng from '../../assets/krishisetu-logo.png'
import logoLightJpg from '../../assets/krishisetu-logo.jpg'

/**
 * Renders the official KrishiSetu logo transparently across all themes:
 * - Default & Dark themes (or dark surface panels): uses the transparent PNG
 *   (lime leaves + golden bridge + crisp light lettering) with zero white box.
 * - Light theme on light surfaces: uses the dark-ink JPG with
 *   mix-blend-mode: multiply to remove the white background cleanly.
 * Preserves original aspect ratio in all variants.
 */
export function BrandLogo({
  variant = 'sidebar',
  tone,
  subtitle = 'Supply Intelligence',
  showSubtitle = false,
  className = '',
  forceDarkSurface = false,
}) {
  const { theme } = useTheme()
  const [imageFailed, setImageFailed] = useState(false)

  const useLightTextAsset =
    forceDarkSurface || tone === 'light' || theme !== 'light'
  const activeSrc = useLightTextAsset ? logoTransparentPng : logoLightJpg
  const modeClass = useLightTextAsset ? 'is-transparent-light' : 'is-multiply-dark'

  if (variant === 'compact') {
    return (
      <div
        className={`ks-brand-logo ks-brand-logo--compact ${modeClass} ${className}`.trim()}
      >
        {!imageFailed ? (
          <img
            src={activeSrc}
            alt="KrishiSetu"
            className="ks-brand-logo-img"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="ks-brand-monogram" aria-label="KrishiSetu">
            KS
          </span>
        )}
      </div>
    )
  }

  return (
    <div
      className={`ks-brand-logo ks-brand-logo--${variant} ${modeClass} ${className}`.trim()}
    >
      {!imageFailed ? (
        <span className="ks-brand-logo-frame">
          <img
            src={activeSrc}
            alt="KrishiSetu"
            className="ks-brand-logo-img"
            onError={() => setImageFailed(true)}
          />
        </span>
      ) : (
        <div className="ks-brand-text-group">
          <span className="ks-brand-wordmark">KrishiSetu</span>
          {showSubtitle && subtitle && (
            <span className="ks-brand-subtitle">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  )
}
