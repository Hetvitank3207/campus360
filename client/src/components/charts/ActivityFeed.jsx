import { memo } from 'react'
import { formatDateTime } from '../../utils/formatters'

const TONE_COLOR = {
  danger: 'var(--danger)',
  warning: 'var(--warning)',
  success: 'var(--success)',
  info: 'var(--info)',
  primary: 'var(--primary)',
}

export const ActivityFeed = memo(function ActivityFeed({ items }) {
  if (!items || items.length === 0) {
    return (
      <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
        No recent campus activity recorded yet.
      </p>
    )
  }

  return (
    <ul
      className="activity-list"
      style={{ listStyle: 'none', padding: 0, margin: 0 }}
    >
      {items.map((item) => (
        <li key={item.id} className="activity-item">
          <span
            className="activity-dot"
            style={{ backgroundColor: TONE_COLOR[item.tone] || 'var(--primary)' }}
            aria-hidden="true"
          />
          <div style={{ minInlineSize: 0, flex: 1 }}>
            <p style={{ fontSize: '0.89rem', fontWeight: 600 }}>{item.title}</p>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {item.actor} • {formatDateTime(item.createdAt)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
})
