import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { getDashboardPathForRole } from '../utils/formatters'

export default function UnauthorizedPage() {
  const { user } = useAuth()
  const homePath = user ? getDashboardPathForRole(user.role) : '/login'

  useEffect(() => {
    document.title = 'Access Denied | Campus360'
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
      <div className="card" style={{ maxInlineSize: '460px', padding: '2rem', textAlign: 'center' }}>
        <div
          className="stat-icon danger"
          style={{ margin: '0 auto 1rem', inlineSize: '54px', blockSize: '54px' }}
          aria-hidden="true"
        >
          <ShieldAlert size={28} />
        </div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>403 – Access Denied</h1>
        <p style={{ color: 'var(--text-secondary)', marginBlock: '0.65rem 1.4rem' }}>
          Your current role (<strong>{user?.role || 'guest'}</strong>) does not
          have permission to access this route.
        </p>
        <Link to={homePath} className="btn btn-primary">
          Return to My Dashboard
        </Link>
      </div>
    </main>
  )
}
