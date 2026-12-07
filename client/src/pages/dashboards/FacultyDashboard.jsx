import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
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
import { AppLayout } from '../../components/layout/AppLayout'
import { useAuth } from '../../hooks/useAuth'
import { useCampusData } from '../../hooks/useCampusData'
import { useUI } from '../../hooks/useUI'
import { COMPLAINT_CATEGORIES } from '../../data/mockData'
import { formatDateTime } from '../../utils/formatters'

export default function FacultyDashboard() {
  const { user } = useAuth()
  const { complaints, bookings, resources, activities, updateBookingStatus } =
    useCampusData()
  const { addToast } = useUI()

  const department = user?.department

  const deptComplaints = useMemo(
    () =>
      complaints.filter(
        (c) => !department || c.department === department
      ),
    [complaints, department]
  )

  const pendingBookings = useMemo(
    () => bookings.filter((b) => b.status === 'Pending'),
    [bookings]
  )

  const stats = useMemo(() => {
    const resolved = deptComplaints.filter((c) => c.status === 'Resolved').length
    const availRes = resources.filter((r) => r.availability).length
    return {
      deptComplaints: deptComplaints.length,
      pendingApprovals: pendingBookings.length,
      resolved,
      availRes,
    }
  }, [deptComplaints, pendingBookings, resources])

  const categoryData = useMemo(
    () =>
      COMPLAINT_CATEGORIES.map((cat) => ({
        label: cat,
        count: deptComplaints.filter((c) => c.category === cat).length,
      })),
    [deptComplaints]
  )

  const handleDecision = (bookingId, status) => {
    const res = updateBookingStatus(bookingId, status, user?.name)
    if (!res.ok) {
      addToast(res.error, 'danger')
      return
    }
    addToast(`Booking ${bookingId} marked as ${status}.`, 'success')
  }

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

      <div className="stats-grid">
        <StatCard
          label="Department Complaints"
          value={stats.deptComplaints}
          meta={`Scoped to ${user?.department}`}
          icon={MessageSquareWarning}
          tone="primary"
        />
        <StatCard
          label="Pending Approvals"
          value={stats.pendingApprovals}
          meta="Booking requests awaiting review"
          icon={ClipboardCheck}
          tone="warning"
        />
        <StatCard
          label="Resolved Issues"
          value={stats.resolved}
          meta="Completed in department"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Available Resources"
          value={stats.availRes}
          meta={`Out of ${resources.length} campus assets`}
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
                  key={b.id}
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
                      {b.resourceName}
                    </p>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {b.userName} ({b.department}) • {b.purpose}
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
                      onClick={() => handleDecision(b.id, 'Approved')}
                    >
                      <Check size={14} aria-hidden="true" />
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDecision(b.id, 'Rejected')}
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
        <ActivityFeed items={activities.slice(0, 5)} />
      </Card>
    </AppLayout>
  )
}
