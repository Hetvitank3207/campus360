import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getDashboardPathForRole } from '../utils/formatters'

export default function NotFoundPage() {
  const { user } = useAuth()
  const homePath = user ? getDashboardPathForRole(user.role) : '/login'

  useEffect(() => {
    document.title = 'Page Not Found | Campus360'
  }, [])

  return (
    <main
      style={{
        minBlockSize: '100dvh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem',
      }}
    >
      <div className="card" style={{ maxInlineSize: '440px', padding: '2rem', textAlign: 'center' }}>
        <p style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--primary)' }}>404</p>
        <h1 style={{ fontSize: '1.35rem', fontWeight: 700, marginBlockStart: '0.25rem' }}>
          Page not found
        </h1>
        <p style={{ color: 'var(--text-secondary)', marginBlock: '0.6rem 1.4rem' }}>
          The Campus360 page you requested does not exist or has moved.
        </p>
        <Link to={homePath} className="btn btn-primary">
          Go to Dashboard
        </Link>
      </div>
    </main>
  )
}
