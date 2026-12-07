import { memo } from 'react'

export const Card = memo(function Card({
  title,
  subtitle,
  actions,
  children,
  className = '',
  noBodyPadding = false,
}) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || actions) && (
        <div className="card-header">
          <div>
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {actions && <div className="toolbar">{actions}</div>}
        </div>
      )}
      {noBodyPadding ? children : <div className="card-body">{children}</div>}
    </section>
  )
})

export const StatCard = memo(function StatCard({
  label,
  value,
  meta,
  icon: Icon,
  tone = 'primary',
}) {
  return (
    <article className="stat-card">
      <div>
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {meta && <p className="stat-meta">{meta}</p>}
      </div>
      {Icon && (
        <div className={`stat-icon ${tone}`} aria-hidden="true">
          <Icon size={20} />
        </div>
      )}
    </article>
  )
})
