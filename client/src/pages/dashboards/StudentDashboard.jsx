import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  Plus,
} from 'lucide-react'
import { ActivityFeed } from '../../components/charts/ActivityFeed'
import { CategoryBarChart } from '../../components/charts/CategoryBarChart'
import { PriorityBadge, StatusBadge } from '../../components/common/Badge'
import { Card, StatCard } from '../../components/common/Card'
import { PageLoader } from '../../components/common/PageLoader'
import { AppLayout } from '../../components/layout/AppLayout'
import { useAuth } from '../../hooks/useAuth'
import { bookingsApi, dashboardApi } from '../../services/api'
import { formatDateTime } from '../../utils/formatters'

export default function StudentDashboard() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [myBookings, setMyBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDashboardData = useCallback(async () => {
    const [statsRes, bookingsRes] = await Promise.all([
      dashboardApi.getStudentStats(),
      bookingsApi.list({ limit: 4 }),
    ])
    return {
      dashboard: statsRes.data,
      bookings: bookingsRes.data || [],
    }
  }, [])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const next = await fetchDashboardData()
      setDashboard(next.dashboard)
      setMyBookings(next.bookings)
    } catch (err) {
      setError(err.message || 'Failed to load student dashboard.')
    } finally {
      setLoading(false)
    }
  }, [fetchDashboardData])

  useEffect(() => {
    let active = true
    fetchDashboardData()
      .then((next) => {
        if (!active) return
        setDashboard(next.dashboard)
        setMyBookings(next.bookings)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Failed to load student dashboard.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchDashboardData])

  const summary = dashboard?.summary || {}
  const categoryData = dashboard?.complaintsByCategory || []
  const recentComplaints = dashboard?.recentComplaints || []
  const activities = dashboard?.recentActivities || []

  return (
    <AppLayout
      title="Student Dashboard"
      subtitle={`Welcome back, ${user?.name} • ${user?.department}`}
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">My Campus Overview</h1>
          <p className="page-lead">
            Track your reported campus issues, resource reservations, and updates.
          </p>
        </div>
        <div className="toolbar">
          <Link to="/complaints" className="btn btn-primary">
            <Plus size={16} aria-hidden="true" />
            Report Problem
          </Link>
          <Link to="/resources" className="btn btn-secondary">
            Book Resource
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert-banner danger" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadDashboard}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <PageLoader label="Loading your campus dashboard..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="My Total Complaints"
              value={summary.totalComplaints ?? 0}
              meta="All submitted tickets"
              icon={MessageSquareWarning}
              tone="primary"
            />
            <StatCard
              label="Pending Requests"
              value={summary.pendingRequests ?? 0}
              meta="Active tickets & pending bookings"
              icon={Clock}
              tone="warning"
            />
            <StatCard
              label="Resolved Complaints"
              value={summary.resolvedComplaints ?? 0}
              meta="Completed resolutions"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Approved Bookings"
              value={summary.approvedBookings ?? 0}
              meta="Confirmed lab & room slots"
              icon={CalendarCheck}
              tone="info"
            />
          </div>

          <div className="dashboard-grid">
            <Card
              title="My Complaints by Category"
              subtitle="Breakdown across campus issue types"
              actions={
                <Link to="/complaints" className="btn btn-ghost btn-sm">
                  View all
                </Link>
              }
            >
              <CategoryBarChart
                data={categoryData}
                caption="Your reported complaints grouped by category."
              />
            </Card>

            <Card title="Recent Campus Activity" subtitle="Latest operational updates">
              <ActivityFeed items={activities} />
            </Card>
          </div>

          <div className="dashboard-grid">
            <Card
              title="My Recent Complaints"
              subtitle="Latest reported tickets"
              actions={
                <Link to="/complaints" className="btn btn-ghost btn-sm">
                  Manage
                </Link>
              }
            >
              {recentComplaints.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>
                  No complaints reported yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {recentComplaints.map((c) => (
                    <div
                      key={c._id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.75rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div style={{ minInlineSize: 0 }}>
                        <p style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                          {c.ticketCode} • {c.title}
                        </p>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {c.category} • {c.location}
                        </p>
                      </div>
                      <div className="toolbar">
                        <PriorityBadge priority={c.priority} />
                        <StatusBadge status={c.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card
              title="My Resource Bookings"
              subtitle="Upcoming & requested slots"
              actions={
                <Link to="/resources" className="btn btn-ghost btn-sm">
                  Book slot
                </Link>
              }
            >
              {myBookings.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>
                  No resource bookings yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {myBookings.map((b) => (
                    <div
                      key={b._id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.75rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div>
                        <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          {b.resourceId?.name || 'Resource'}
                        </p>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {formatDateTime(b.startTime)} – {formatDateTime(b.endTime)}
                        </p>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </AppLayout>
  )
}
