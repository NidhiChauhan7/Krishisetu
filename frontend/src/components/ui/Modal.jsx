import React, { useEffect } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './Button'

export function Modal({ title, subtitle, onClose, children, className = '' }) {
  useEffect(() => {
    function handleKey(event) {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      className="ks-modal-backdrop"
      onMouseDown={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`ks-modal ${className}`.trim()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="ks-modal-header">
          <div>
            {title && <h3 className="ks-modal-title">{title}</h3>}
            {subtitle && <p className="ks-modal-subtitle">{subtitle}</p>}
          </div>
          <IconButton onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  )
}
