import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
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
import { PageLoader } from '../../components/common/PageLoader'
import { AppLayout } from '../../components/layout/AppLayout'
import { dashboardApi, resourcesApi } from '../../services/api'

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [isCached, setIsCached] = useState(false)
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDashboardData = useCallback(async () => {
    const [statsRes, resourcesRes] = await Promise.all([
      dashboardApi.getAdminStats(),
      resourcesApi.list({ limit: 4 }),
    ])
    return {
      dashboard: statsRes.data,
      isCached: Boolean(statsRes.cached),
      resources: resourcesRes.data || [],
    }
  }, [])

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const next = await fetchDashboardData()
      setDashboard(next.dashboard)
      setIsCached(next.isCached)
      setResources(next.resources)
    } catch (err) {
      setError(err.message || 'Failed to load admin analytics.')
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
        setIsCached(next.isCached)
        setResources(next.resources)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Failed to load admin analytics.')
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
  const statusBreakdown = dashboard?.complaintsByStatus || []
  const activities = dashboard?.recentActivities || []

  return (
    <AppLayout
      title="Admin Control Center"
      subtitle="Campus-wide analytics, ticket triage, resources & user governance"
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">Campus360 Admin Dashboard</h1>
          <p className="page-lead">
            Full visibility across complaints, facility bookings, and user accounts{' '}
            <span className="badge badge-neutral" style={{ marginInlineStart: '0.35rem' }}>
              {isCached ? 'Served from Node Cache' : 'Fresh MongoDB Query'}
            </span>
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
        <PageLoader label="Loading campus analytics..." />
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Complaints"
              value={summary.totalComplaints ?? 0}
              meta="Across all campus blocks"
              icon={MessageSquareWarning}
              tone="primary"
            />
            <StatCard
              label="Pending Requests"
              value={summary.pendingRequests ?? 0}
              meta="Open tickets & booking approvals"
              icon={Clock}
              tone="warning"
            />
            <StatCard
              label="Resolved & Approved"
              value={summary.resolvedRequests ?? 0}
              meta="Completed complaints & slots"
              icon={CheckCircle2}
              tone="success"
            />
            <StatCard
              label="Active Users"
              value={summary.activeUsers ?? 0}
              meta={`${summary.availableResources ?? 0} of ${summary.totalResources ?? 0} resources active`}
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
              <ActivityFeed items={activities} />
            </Card>
          </div>

          <div className="dashboard-grid">
            <Card title="Ticket Pipeline Status" subtitle="Workflow stage distribution">
              <div
                className="stats-grid"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}
              >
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
                    <p
                      style={{
                        fontSize: '1.5rem',
                        fontWeight: 800,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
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
                {resources.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No resources found.</p>
                ) : (
                  resources.map((res) => (
                    <div
                      key={res._id}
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
                          <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                            {res.name}
                          </p>
                          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {res.type} • {res.location}
                          </p>
                        </div>
                      </div>
                      <StatusBadge
                        status={res.availability ? 'Available' : 'Unavailable'}
                      />
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </AppLayout>
  )
}
