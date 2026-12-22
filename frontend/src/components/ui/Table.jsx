import React from 'react'
import { SearchInput } from './Input'

export function TableToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records…',
  count,
  countLabel = 'records',
  extra,
}) {
  return (
    <div className="ks-table-toolbar">
      <SearchInput
        value={searchValue}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
        aria-label={searchPlaceholder}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {extra}
        {typeof count === 'number' && (
          <span className="ks-table-count">
            {count} {count === 1 ? countLabel.replace(/s$/, '') : countLabel}
          </span>
        )}
      </div>
    </div>
  )
}

export function DataTable({ headers = [], children }) {
  return (
    <div className="ks-table-wrap">
      <table className="ks-table">
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
