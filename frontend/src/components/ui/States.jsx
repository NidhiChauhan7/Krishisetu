import React from 'react'

export function LoadingState({ message = 'Loading data…' }) {
  return (
    <div className="ks-loading" role="status" aria-live="polite">
      <div className="ks-spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export function SkeletonRows({ columns = 5, rows = 4 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <tr key={rowIndex} className="ks-skeleton-row" aria-hidden="true">
          {Array.from({ length: columns }).map((__, colIndex) => (
            <td key={colIndex}>
              <div
                className="ks-skeleton"
                style={{ width: colIndex === 0 ? '70%' : colIndex === columns - 1 ? '55%' : '82%' }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="ks-empty">
      {Icon && (
        <div className="ks-empty-icon" aria-hidden="true">
          <Icon size={22} />
        </div>
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="ks-empty-action">{action}</div>}
    </div>
  )
}
