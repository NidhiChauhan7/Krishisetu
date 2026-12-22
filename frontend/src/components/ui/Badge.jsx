import React from 'react'

export function resolveStatusTone(value) {
  const s = String(value || '').toLowerCase()
  if (
    s.includes('deliver') ||
    s.includes('optimal') ||
    s.includes('available') && !s.includes('unavailable') ||
    s.includes('verified') ||
    s.includes('good') ||
    s.includes('low') ||
    s.includes('normal') ||
    s.includes('confirmed')
  ) {
    return 'success'
  }
  if (
    s.includes('high') ||
    s.includes('critical') ||
    s.includes('unavailable') ||
    s.includes('delay') ||
    s.includes('error')
  ) {
    return 'danger'
  }
  if (
    s.includes('warning') ||
    s.includes('pending') ||
    s.includes('surplus') ||
    s.includes('fair') ||
    s.includes('ready')
  ) {
    return 'warning'
  }
  if (
    s.includes('transit') ||
    s.includes('registered') ||
    s.includes('assigned') ||
    s.includes('process')
  ) {
    return 'primary'
  }
  return 'neutral'
}

export function StatusBadge({
  tone = 'neutral',
  dot = false,
  className = '',
  children,
}) {
  return (
    <span className={`ks-badge ks-badge--${tone} ${className}`.trim()}>
      {dot && <span className="ks-badge-dot" aria-hidden="true" />}
      {children}
    </span>
  )
}

export function GradeBadge({ grade }) {
  return <span className="ks-grade">{grade}</span>
}
