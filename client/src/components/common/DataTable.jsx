import { memo, useId } from 'react'

export const DataTable = memo(function DataTable({
  caption,
  columns,
  rows,
  rowKey = 'id',
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search or filter criteria.',
}) {
  const captionId = useId()

  if (!rows || rows.length === 0) {
    return (
      <div style={{ padding: '2.5rem 1.25rem', textAlign: 'center' }}>
        <p style={{ fontWeight: 700, marginBlockEnd: '0.25rem' }}>{emptyTitle}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
          {emptyDescription}
        </p>
      </div>
    )
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="table-wrapper"
    >
      <table className="data-table">
        <caption id={captionId}>{caption}</caption>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]}>
              {columns.map((col, idx) => {
                const content = col.render ? col.render(row) : row[col.key]
                if (idx === 0) {
                  return (
                    <th key={col.key} scope="row">
                      {content}
                    </th>
                  )
                }
                return (
                  <td key={col.key} data-label={col.label}>
                    {content}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
})
