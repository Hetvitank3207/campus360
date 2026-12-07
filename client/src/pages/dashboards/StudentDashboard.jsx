import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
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
import { AppLayout } from '../../components/layout/AppLayout'
import { useAuth } from '../../hooks/useAuth'
import { useCampusData } from '../../hooks/useCampusData'
import { COMPLAINT_CATEGORIES } from '../../data/mockData'
import { formatDateTime } from '../../utils/formatters'

export default function StudentDashboard() {
  const { user } = useAuth()
  const { complaints, bookings, activities } = useCampusData()

  const myComplaints = useMemo(
    () => complaints.filter((c) => c.createdBy === user?.id),
    [complaints, user?.id]
  )

  const myBookings = useMemo(
    () => bookings.filter((b) => b.userId === user?.id),
    [bookings, user?.id]
  )

  const stats = useMemo(() => {
    const resolved = myComplaints.filter((c) => c.status === 'Resolved').length
    const pendingComplaints = myComplaints.filter((c) => c.status !== 'Resolved').length
    const pendingBookings = myBookings.filter((b) => b.status === 'Pending').length
    const approvedBookings = myBookings.filter((b) => b.status === 'Approved').length
    return {
      totalComplaints: myComplaints.length,
      pendingRequests: pendingComplaints + pendingBookings,
      resolved,
      approvedBookings,
    }
  }, [myComplaints, myBookings])

  const categoryData = useMemo(
    () =>
      COMPLAINT_CATEGORIES.map((cat) => ({
        label: cat,
        count: myComplaints.filter((c) => c.category === cat).length,
      })),
    [myComplaints]
  )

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

      <div className="stats-grid">
        <StatCard
          label="My Total Complaints"
          value={stats.totalComplaints}
          meta="All submitted tickets"
          icon={MessageSquareWarning}
          tone="primary"
        />
        <StatCard
          label="Pending Requests"
          value={stats.pendingRequests}
          meta="Active tickets & pending bookings"
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Resolved Complaints"
          value={stats.resolved}
          meta="Completed resolutions"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Approved Bookings"
          value={stats.approvedBookings}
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
          <ActivityFeed items={activities.slice(0, 5)} />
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
          {myComplaints.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No complaints reported yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {myComplaints.slice(0, 4).map((c) => (
                <div
                  key={c.id}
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
                      {c.id} • {c.title}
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
            <p style={{ color: 'var(--text-muted)' }}>No resource bookings yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {myBookings.slice(0, 4).map((b) => (
                <div
                  key={b.id}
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
                    <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{b.resourceName}</p>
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
    </AppLayout>
  )
}
