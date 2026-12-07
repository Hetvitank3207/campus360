import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Boxes,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  Users,
} from 'lucide-react'
import { ActivityFeed } from '../../components/charts/ActivityFeed'
import { CategoryBarChart } from '../../components/charts/CategoryBarChart'
import { StatusBadge } from '../../components/common/Badge'
import { Card, StatCard } from '../../components/common/Card'
import { AppLayout } from '../../components/layout/AppLayout'
import { useCampusData } from '../../hooks/useCampusData'
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES } from '../../data/mockData'

export default function AdminDashboard() {
  const { complaints, bookings, resources, users, activities } = useCampusData()

  const stats = useMemo(() => {
    const pendingComplaints = complaints.filter((c) => c.status !== 'Resolved').length
    const pendingBookings = bookings.filter((b) => b.status === 'Pending').length
    const resolvedComplaints = complaints.filter((c) => c.status === 'Resolved').length
    const activeUsers = users.filter((u) => u.isActive).length
    return {
      totalComplaints: complaints.length,
      pendingRequests: pendingComplaints + pendingBookings,
      resolvedRequests:
        resolvedComplaints + bookings.filter((b) => b.status === 'Approved').length,
      activeUsers,
      availableResources: resources.filter((r) => r.availability).length,
    }
  }, [complaints, bookings, users, resources])

  const categoryData = useMemo(
    () =>
      COMPLAINT_CATEGORIES.map((cat) => ({
        label: cat,
        count: complaints.filter((c) => c.category === cat).length,
      })),
    [complaints]
  )

  const statusBreakdown = useMemo(
    () =>
      COMPLAINT_STATUSES.map((status) => ({
        status,
        count: complaints.filter((c) => c.status === status).length,
      })),
    [complaints]
  )

  return (
    <AppLayout
      title="Admin Control Center"
      subtitle="Campus-wide analytics, ticket triage, resources & user governance"
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">Campus360 Admin Dashboard</h1>
          <p className="page-lead">
            Full visibility across complaints, facility bookings, user accounts, and
            operational SLA.
          </p>
        </div>
        <div className="toolbar">
          <Link to="/complaints" className="btn btn-primary">
            Triage Complaints
          </Link>
          <Link to="/resources" className="btn btn-secondary">
            Manage Resources
          </Link>
          <Link to="/users" className="btn btn-secondary">
            Manage Users
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          label="Total Complaints"
          value={stats.totalComplaints}
          meta="Across all campus blocks"
          icon={MessageSquareWarning}
          tone="primary"
        />
        <StatCard
          label="Pending Requests"
          value={stats.pendingRequests}
          meta="Open tickets & booking approvals"
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Resolved & Approved"
          value={stats.resolvedRequests}
          meta="Completed complaints & slots"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Active Users"
          value={stats.activeUsers}
          meta={`${users.length} total accounts • ${stats.availableResources} active resources`}
          icon={Users}
          tone="info"
        />
      </div>

      <div className="dashboard-grid">
        <Card
          title="Complaints by Category"
          subtitle="Live distribution across Electricity, Wi-Fi, Classroom, and Cleaning"
          actions={
            <Link to="/complaints" className="btn btn-ghost btn-sm">
              Open queue
            </Link>
          }
        >
          <CategoryBarChart
            data={categoryData}
            caption="Total campus complaints grouped by operational category."
          />
        </Card>

        <Card title="Recent Campus Activities" subtitle="Audit trail across modules">
          <ActivityFeed items={activities.slice(0, 6)} />
        </Card>
      </div>

      <div className="dashboard-grid">
        <Card title="Ticket Pipeline Status" subtitle="Workflow stage distribution">
          <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
            {statusBreakdown.map((item) => (
              <div
                key={item.status}
                style={{
                  padding: '0.9rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                <StatusBadge status={item.status} />
                <p style={{ fontSize: '1.5rem', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  {item.count}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Resource Utilization Snapshot"
          subtitle="Campus equipment & space status"
          actions={
            <Link to="/resources" className="btn btn-ghost btn-sm">
              Manage
            </Link>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {resources.slice(0, 4).map((res) => (
              <div
                key={res.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.65rem 0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Boxes size={16} aria-hidden="true" color="var(--primary)" />
                  <div>
                    <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{res.name}</p>
                    <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {res.type} • {res.location}
                    </p>
                  </div>
                </div>
                <StatusBadge status={res.availability ? 'Available' : 'Unavailable'} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  )
}
