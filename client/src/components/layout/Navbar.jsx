import { memo, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Menu, Moon, RefreshCw, Sun } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useCampusData } from '../../hooks/useCampusData'
import { useUI } from '../../hooks/useUI'
import { formatDateTime } from '../../utils/formatters'
import { RoleBadge } from '../common/Badge'

export const Navbar = memo(function Navbar({ title, subtitle }) {
  const { user } = useAuth()
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    refreshNotifications,
  } = useCampusData()
  const { theme, toggleTheme, setSidebarOpen } = useUI()
  const [notifOpen, setNotifOpen] = useState(false)
  const popoverRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <div className="topbar-title-group">
          <p className="topbar-title">{title}</p>
          {subtitle && <p className="topbar-subtitle">{subtitle}</p>}
        </div>
      </div>

      <div className="topbar-actions">
        {user && <RoleBadge role={user.role} />}

        <button
          type="button"
          className="icon-btn"
          onClick={refreshNotifications}
          aria-label="Refresh notifications"
          title="Refresh notifications"
        >
          <RefreshCw size={17} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun size={18} aria-hidden="true" />
          ) : (
            <Moon size={18} aria-hidden="true" />
          )}
        </button>

        <div className="notif-popover-wrap" ref={popoverRef}>
          <button
            type="button"
            className="icon-btn"
            aria-expanded={notifOpen}
            aria-label={`Notifications (${unreadCount} unread)`}
            onClick={() => {
              setNotifOpen((prev) => !prev)
              refreshNotifications()
            }}
          >
            <Bell size={18} aria-hidden="true" />
            {unreadCount > 0 && <span className="notif-dot" aria-hidden="true" />}
          </button>

          {notifOpen && (
            <div className="notif-dropdown" role="region" aria-label="Recent notifications">
              <div className="notif-dropdown-head">
                <strong style={{ fontSize: '0.9rem' }}>
                  Notifications ({unreadCount})
                </strong>
                <Link
                  to="/notifications"
                  onClick={() => setNotifOpen(false)}
                  style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600 }}
                >
                  View all
                </Link>
              </div>
              <div className="notif-dropdown-list">
                {notifications.length === 0 ? (
                  <p style={{ padding: '1rem', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    You are all caught up.
                  </p>
                ) : (
                  notifications.slice(0, 5).map((item) => {
                    const id = item._id || item.id
                    return (
                      <button
                        key={id}
                        type="button"
                        className={`notif-item ${!item.isRead ? 'unread' : ''}`}
                        onClick={() => markNotificationRead(id)}
                      >
                        <span style={{ fontSize: '0.83rem', fontWeight: item.isRead ? 400 : 600 }}>
                          {item.message}
                        </span>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {formatDateTime(item.createdAt)}
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
})
