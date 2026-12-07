import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle } from 'lucide-react'
import { FormField } from '../components/common/FormField'
import { useAuth } from '../hooks/useAuth'
import { useCampusData } from '../hooks/useCampusData'
import { useUI } from '../hooks/useUI'
import { getDashboardPathForRole } from '../utils/formatters'

export default function RegisterPage() {
  const { register, isAuthenticated, user, error, clearError } = useAuth()
  const { registerUserRecord } = useCampusData()
  const { addToast } = useUI()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    department: 'Computer Science',
    role: 'student',
    password: '',
  })

  useEffect(() => {
    document.title = 'Create Account | Campus360'
    if (isAuthenticated && user) {
      navigate(getDashboardPathForRole(user.role), { replace: true })
    }
    return () => clearError()
  }, [isAuthenticated, user, navigate, clearError])

  const handleSubmit = (e) => {
    e.preventDefault()
    const res = register(form)
    if (res.ok) {
      registerUserRecord(res.user)
      addToast('Account created successfully!', 'success')
      navigate(getDashboardPathForRole(res.user.role), { replace: true })
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero" aria-label="Campus360 onboarding">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="brand-mark" aria-hidden="true">
              C360
            </div>
            <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>Campus360</span>
          </div>
          <h1
            style={{
              fontSize: 'clamp(1.9rem, 3vw, 2.6rem)',
              fontWeight: 800,
              lineHeight: 1.15,
              marginBlock: '2rem 1rem',
              letterSpacing: '-0.03em',
            }}
          >
            Join Your Campus Operations Network.
          </h1>
          <p style={{ color: '#cbd5e1', maxInlineSize: '46ch', fontSize: '1rem' }}>
            Create a Student, Faculty, or Administrator profile to submit
            complaints, book campus facilities, and stay synced with real-time
            updates.
          </p>
        </div>
        <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
          Phase 1 Frontend Preview • Protected Role-Based Routing
        </p>
      </section>

      <main className="auth-panel">
        <div className="auth-card">
          <h1 style={{ fontSize: '1.55rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Create Campus360 Account
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBlock: '0.35rem 1.25rem' }}>
            Fill in your details to access your role dashboard.
          </p>

          {error && (
            <div className="alert-banner danger" role="alert" style={{ marginBlockEnd: '1rem' }}>
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <FormField label="Full Name" required>
              {(props) => (
                <input
                  {...props}
                  type="text"
                  className="input"
                  autoComplete="name"
                  placeholder="e.g. Aarav Sharma"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              )}
            </FormField>

            <FormField label="Campus Email" required>
              {(props) => (
                <input
                  {...props}
                  type="email"
                  className="input"
                  autoComplete="email"
                  placeholder="you@campus360.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              )}
            </FormField>

            <div className="form-row-2">
              <FormField label="Role" required>
                {(props) => (
                  <select
                    {...props}
                    className="select"
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Admin</option>
                  </select>
                )}
              </FormField>

              <FormField label="Department" required>
                {(props) => (
                  <select
                    {...props}
                    className="select"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Mechanical">Mechanical</option>
                    <option value="Campus Operations">Campus Operations</option>
                  </select>
                )}
              </FormField>
            </div>

            <FormField
              label="Password"
              hint="Minimum 6 characters."
              required
            >
              {(props) => (
                <input
                  {...props}
                  type="password"
                  className="input"
                  autoComplete="new-password"
                  minLength={6}
                  placeholder="Create password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              )}
            </FormField>

            <button type="submit" className="btn btn-primary" style={{ inlineSize: '100%' }}>
              Create Account
            </button>
          </form>

          <p
            style={{
              textAlign: 'center',
              marginBlockStart: '1.25rem',
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
            }}
          >
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
