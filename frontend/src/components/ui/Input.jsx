import React from 'react'
import { Search } from 'lucide-react'

export function Input({
  label,
  hint,
  error,
  className = '',
  wrapperClassName = '',
  ...props
}) {
  return (
    <label className={`ks-field ${wrapperClassName}`.trim()}>
      {label && <span className="ks-field-label">{label}</span>}
      <input
        className={`ks-input ${error ? 'ks-input--error' : ''} ${className}`.trim()}
        {...props}
      />
      {error ? (
        <span className="ks-field-error">{error}</span>
      ) : (
        hint && <span className="ks-field-hint">{hint}</span>
      )}
    </label>
  )
}

export function Select({
  label,
  hint,
  error,
  className = '',
  wrapperClassName = '',
  children,
  ...props
}) {
  return (
    <label className={`ks-field ${wrapperClassName}`.trim()}>
      {label && <span className="ks-field-label">{label}</span>}
      <select
        className={`ks-select ${error ? 'ks-input--error' : ''} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <span className="ks-field-error">{error}</span>
      ) : (
        hint && <span className="ks-field-hint">{hint}</span>
      )}
    </label>
  )
}

export function Checkbox({ label, className = '', ...props }) {
  return (
    <label className={`ks-checkbox-field ${className}`.trim()}>
      <input type="checkbox" className="ks-checkbox" {...props} />
      <span>{label}</span>
    </label>
  )
}

export function SearchInput({
  className = '',
  children,
  ...props
}) {
  return (
    <div className={`ks-search-box ${className}`.trim()}>
      <Search size={16} aria-hidden="true" />
      <input type="search" {...props} />
      {children}
    </div>
  )
}
