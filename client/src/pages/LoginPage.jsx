import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, ShieldCheck } from 'lucide-react'
import { FormField } from '../components/common/FormField'
import { useAuth } from '../hooks/useAuth'
import { useUI } from '../hooks/useUI'
import { getDashboardPathForRole } from '../utils/formatters'

export default function LoginPage() {
  const {
    login,
    loginWithDemoRole,
    isAuthenticated,
    user,
    loading,
    error,
    clearError,
  } = useAuth()
  const { addToast } = useUI()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    document.title = 'Sign In | Campus360'
    if (isAuthenticated && user) {
      navigate(getDashboardPathForRole(user.role), { replace: true })
    }
    return () => clearError()
  }, [isAuthenticated, user, navigate, clearError])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const res = await login(email, password)
    if (res.ok) {
      addToast(`Welcome back, ${res.user.name}!`, 'success')
      navigate(getDashboardPathForRole(res.user.role), { replace: true })
    }
  }

  const handleDemoLogin = async (role) => {
    const res = await loginWithDemoRole(role)
    if (res.ok) {
      addToast(`Signed in as ${res.user.name} (${role})`, 'success')
      navigate(getDashboardPathForRole(res.user.role), { replace: true })
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-label="Campus360 overview">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="brand-mark" aria-hidden="true">
              C360
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>Campus360</span>
          </div>
          <h1
            style={{
              fontSize: 'clamp(2rem, 3.2vw, 2.8rem)',
              fontWeight: 800,
              lineHeight: 1.15,
              marginBlock: '2rem 1rem',
              letterSpacing: '-0.03em',
            }}
          >
            Smart Campus Operations, Unified in One Workspace.
          </h1>
          <p style={{ color: '#cbd5e1', maxInlineSize: '46ch', fontSize: '1.02rem' }}>
            Report campus maintenance issues, reserve laboratories and equipment
            without double-booking conflicts, and monitor real-time resolution
            workflows across students, faculty, and administration.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '0.85rem',
          }}
        >
          {[
            { title: 'Role Dashboards', desc: 'Student, Faculty & Admin portals' },
            { title: 'Zero Double-Booking', desc: 'Overlap-aware slot scheduling' },
            { title: 'Async Alerts', desc: 'Event-driven MongoDB notifications' },
          ].map((item) => (
            <div
              key={item.title}
              style={{
                padding: '1rem',
                borderRadius: 'var(--radius-md)',
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <p style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.title}</p>
              <p style={{ fontSize: '0.78rem', color: '#94a3b8', marginBlockStart: '0.25rem' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      <main className="auth-panel">
        <div className="auth-card">
          <h1 style={{ fontSize: '1.55rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Sign in to Campus360
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBlock: '0.35rem 1.35rem' }}>
            Sign in with your MongoDB-backed account or seeded demo roles.
          </p>

          {error && (
            <div className="alert-banner danger" role="alert" style={{ marginBlockEnd: '1rem' }}>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <FormField label="Campus Email" required>
              {(props) => (
                <input
                  {...props}
                  type="email"
                  className="input"
                  autoComplete="email"
                  placeholder="name@campus360.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              )}
            </FormField>

            <FormField label="Password" required>
              {(props) => (
                <input
                  {...props}
                  type="password"
                  className="input"
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              )}
            </FormField>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ inlineSize: '100%' }}
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div
            style={{
              marginBlockStart: '1.35rem',
              paddingBlockStart: '1.15rem',
              borderBlockStart: '1px solid var(--border)',
            }}
          >
            <p
              style={{
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <ShieldCheck size={15} aria-hidden="true" />
              Seeded Demo Accounts (run server seed first)
            </p>
            <div className="demo-roles">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loading}
                onClick={() => handleDemoLogin('student')}
              >
                Student
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loading}
                onClick={() => handleDemoLogin('faculty')}
              >
                Faculty
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={loading}
                onClick={() => handleDemoLogin('admin')}
              >
                Admin
              </button>
            </div>
          </div>

          <p
            style={{
              textAlign: 'center',
              marginBlockStart: '1.25rem',
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
            }}
          >
            New to Campus360?{' '}
            <Link
              to="/register"
              style={{ color: 'var(--primary)', fontWeight: 600 }}
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
