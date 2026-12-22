import React from 'react'
import { AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react'

export function Card({ padded = false, className = '', as: Tag = 'section', children, ...rest }) {
  return (
    <Tag
      className={`ks-card ${padded ? 'ks-card--padded' : ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Tag>
  )
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`ks-card-header ${className}`.trim()}>
      <div>
        {title && <h3 className="ks-card-title">{title}</h3>}
        {subtitle && <p className="ks-card-subtitle">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function MetricCard({
  title,
  value,
  meta,
  tone = 'primary',
  icon: Icon,
}) {
  return (
    <div className={`ks-metric-card ks-metric-card--${tone}`}>
      <div className="ks-metric-top">
        <span>{title}</span>
        {Icon && (
          <span className="ks-metric-icon" aria-hidden="true">
            <Icon size={15} />
          </span>
        )}
      </div>
      <strong className="ks-metric-value">{value}</strong>
      {meta && <small className="ks-metric-meta">{meta}</small>}
    </div>
  )
}

export function AlertBanner({ variant = 'success', children, className = '' }) {
  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'warning'
      ? AlertTriangle
      : CheckCircle2

  return (
    <div
      className={`ks-alert ks-alert--${variant} ${className}`.trim()}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <Icon aria-hidden="true" />
      <span>{children}</span>
    </div>
  )
}
