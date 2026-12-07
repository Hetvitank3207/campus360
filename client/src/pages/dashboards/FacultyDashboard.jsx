import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MessageSquareWarning,
  X,
} from 'lucide-react'
import { ActivityFeed } from '../../components/charts/ActivityFeed'
import { CategoryBarChart } from '../../components/charts/CategoryBarChart'
import { StatusBadge } from '../../components/common/Badge'
import { Card, StatCard } from '../../components/common/Card'
import { PageLoader } from '../../components/common/PageLoader'
import { AppLayout } from '../../components/layout/AppLayout'
import { useAuth } from '../../hooks/useAuth'
import { useCampusData } from '../../hooks/useCampusData'
import { useUI } from '../../hooks/useUI'
import { bookingsApi, dashboardApi } from '../../services/api'
import { formatDateTime } from '../../utils/formatters'

export default function FacultyDashboard() {
  const { user } = useAuth()
  const { scheduleNotificationSync } = useCampusData()
  const { addToast } = useUI()

  const [dashboard, setDashboard] = useState(null)
  const [pendingBookings, setPendingBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDashboardData = useCallback(async () => {
    const [statsRes, bookingsRes] = await Promise.all([
      dashboardApi.getFacultyStats(),
      bookingsApi.list({ status: 'Pending', limit: 6 }),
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
      setPendingBookings(next.bookings)
    } catch (err) {
      setError(err.message || 'Failed to load faculty dashboard.')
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
        setPendingBookings(next.bookings)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Failed to load faculty dashboard.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [fetchDashboardData])

  const handleDecision = async (bookingId, bookingCode, status) => {
    try {
      await bookingsApi.updateStatus(bookingId, status)
      addToast(`Booking ${bookingCode} marked as ${status}.`, 'success')
      await loadDashboard()
      scheduleNotificationSync()
    } catch (err) {
      addToast(err.message || 'Could not update booking.', 'danger')
    }
  }

  const summary = dashboard?.summary || {}
  const categoryData = dashboard?.complaintsByCategory || []
  const activities = dashboard?.recentActivities || []

  return (
    <AppLayout
      title="Faculty Dashboard"
      subtitle={`${user?.department} Department Overview`}
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">Department Operations & Approvals</h1>
          <p className="page-lead">
            Monitor {user?.department} issues, review pending resource bookings, and
            track department readiness.
          </p>
        </div>
        <div className="toolbar">
          <Link to="/complaints" className="btn btn-primary">
            Report Issue
          </Link>
          <Link to="/resources" className="btn btn-secondary">
            All Bookings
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
        <PageLoader label="Loading department analytics..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Department Complaints"
              value={summary.totalComplaints ?? 0}
              meta={`Scoped to ${user?.department}`}
              icon={MessageSquareWarning}
              tone="primary"
            />
            <StatCard
              label="Pending Approvals"
              value={summary.pendingBookings ?? 0}
              meta="Booking requests awaiting review"
              icon={ClipboardCheck}
              tone="warning"
            />
            <StatCard
              label="Resolved Issues"
              value={summary.resolvedComplaints ?? 0}
              meta="Completed in department"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Available Resources"
              value={summary.availableResources ?? 0}
              meta={`Out of ${summary.totalResources ?? 0} campus assets`}
              icon={Building2}
              tone="info"
            />
          </div>

          <div className="dashboard-grid">
            <Card
              title="Booking Requests Awaiting Approval"
              subtitle="Approve or reject with automatic double-booking prevention"
              actions={
                <Link to="/resources" className="btn btn-ghost btn-sm">
                  Open Resources
                </Link>
              }
            >
              {pendingBookings.length === 0 ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--text-muted)' }}>
                  <Clock size={18} aria-hidden="true" />
                  <span>No pending booking approvals right now.</span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  {pendingBookings.map((b) => (
                    <div
                      key={b._id}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.85rem',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <div>
                        <p style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          {b.resourceId?.name || 'Campus Resource'}
                        </p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {b.userId?.name || 'Student'} ({b.department}) • {b.purpose}
                        </p>
                        <p style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
                          {formatDateTime(b.startTime)} – {formatDateTime(b.endTime)}
                        </p>
                      </div>
                      <div className="toolbar">
                        <StatusBadge status={b.status} />
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() =>
                            handleDecision(b._id, b.bookingCode, 'Approved')
                          }
                        >
                          <Check size={14} aria-hidden="true" />
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            handleDecision(b._id, b.bookingCode, 'Rejected')
                          }
                        >
                          <X size={14} aria-hidden="true" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card title="Department Complaints by Category" subtitle="Issue distribution">
              <CategoryBarChart
                data={categoryData}
                caption={`Complaints logged under ${user?.department}.`}
              />
            </Card>
          </div>

          <Card title="Recent Campus Activity" subtitle="Latest operational log">
            <ActivityFeed items={activities} />
          </Card>
        </>
      )}
    </AppLayout>
  )
}
