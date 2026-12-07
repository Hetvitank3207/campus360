import { memo } from 'react'

const BAR_COLORS = {
  Electricity: '#f59e0b',
  'Wi-Fi': '#0ea5e9',
  Classroom: '#6366f1',
  Cleaning: '#10b981',
}

export const CategoryBarChart = memo(function CategoryBarChart({
  data,
  caption = 'Complaints distribution across campus categories.',
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.count))

  return (
    <figure style={{ margin: 0 }}>
      <div className="bar-chart">
        {data.map((item) => {
          const pct = Math.round((item.count / maxVal) * 100)
          const color = BAR_COLORS[item.label] || 'var(--primary)'
          return (
            <div key={item.label} className="bar-row">
              <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
                {item.label}
              </span>
              <div className="bar-track" aria-hidden="true">
                <div
                  className="bar-fill"
                  style={{
                    inlineSize: `${pct}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
              <span
                style={{
                  textAlign: 'end',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {item.count}
              </span>
            </div>
          )
        })}
      </div>
      <figcaption
        style={{
          marginBlockStart: '1rem',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
        }}
      >
        {caption}
      </figcaption>
    </figure>
  )
})
