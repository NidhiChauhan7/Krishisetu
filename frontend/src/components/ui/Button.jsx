import React from 'react'

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  loading = false,
  type = 'button',
  className = '',
  children,
  disabled,
  ...rest
}) {
  const classes = [
    'ks-btn',
    `ks-btn--${variant}`,
    size !== 'md' ? `ks-btn--${size}` : '',
    block ? 'ks-btn--block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && (
        <span
          className={`ks-spinner ks-spinner--sm ${
            variant === 'primary' || variant === 'danger' ? 'ks-spinner--light' : ''
          }`}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  )
}

export function IconButton({
  className = '',
  type = 'button',
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      className={`ks-icon-btn ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  )
}
