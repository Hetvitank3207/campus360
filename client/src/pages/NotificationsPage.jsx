import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Bell, CheckCheck } from 'lucide-react'
import { Card } from '../components/common/Card'
import { AppLayout } from '../components/layout/AppLayout'
import { useAuth } from '../hooks/useAuth'
import { useCampusData } from '../hooks/useCampusData'
import { useUI } from '../hooks/useUI'
import { formatDateTime } from '../utils/formatters'

export default function NotificationsPage() {
  const { user } = useAuth()
  const {
    notifications,
    unreadCount,
    notificationsLoading,
    notificationsError,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCampusData()
  const { addToast } = useUI()
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    refreshNotifications()
  }, [refreshNotifications])

  const displayed = useMemo(() => {
    if (filter === 'unread') return notifications.filter((n) => !n.isRead)
    return notifications
  }, [notifications, filter])

  return (
    <AppLayout
      title="Notifications"
      subtitle="Asynchronous alerts for complaints, bookings, and campus events"
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">Notification History</h1>
          <p className="page-lead">
            {unreadCount} unread alert{unreadCount === 1 ? '' : 's'} for your{' '}
            {user?.role} workspace.
          </p>
        </div>

        <div className="toolbar">
          <button
            type="button"
            className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('all')}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filter === 'unread' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilter('unread')}
          >
            Unread ({unreadCount})
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={unreadCount === 0}
            onClick={async () => {
              await markAllNotificationsRead()
              addToast('All notifications marked as read.', 'success')
            }}
          >
            <CheckCheck size={15} aria-hidden="true" />
            Mark All Read
          </button>
        </div>
      </div>

      {notificationsError && (
        <div className="alert-banner danger" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span style={{ flex: 1 }}>{notificationsError}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={refreshNotifications}
          >
            Retry
          </button>
        </div>
      )}

      <Card>
        {notificationsLoading ? (
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '1.5rem' }}>
            Loading notifications...
          </p>
        ) : displayed.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <Bell
              size={28}
              style={{ color: 'var(--text-muted)', marginBlockEnd: '0.5rem' }}
              aria-hidden="true"
            />
            <p style={{ fontWeight: 700 }}>No notifications to display</p>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Updates to your complaints and booking approvals appear here.
            </p>
          </div>
        ) : (
          <ul
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '0.65rem',
            }}
          >
            {displayed.map((item) => {
              const id = item._id || item.id
              return (
                <li
                  key={id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.9rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border)',
                    background: item.isRead
                      ? 'var(--bg-surface)'
                      : 'var(--primary-soft)',
                  }}
                >
                  <div>
                    <p style={{ fontWeight: item.isRead ? 500 : 700 }}>
                      {item.message}
                    </p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBlockStart: '0.2rem' }}>
                      {(item.type || 'system').toUpperCase()} •{' '}
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>

                  {!item.isRead ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => markNotificationRead(id)}
                    >
                      Mark as read
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      Read
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </AppLayout>
  )
}
