import { memo } from 'react'
import { NavLink } from 'react-router-dom'
import {
  Bell,
  Boxes,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useCampusData } from '../../hooks/useCampusData'
import { useUI } from '../../hooks/useUI'
import { getDashboardPathForRole, getInitials } from '../../utils/formatters'

export const Sidebar = memo(function Sidebar() {
  const { user, logout } = useAuth()
  const { notifications } = useCampusData()
  const { sidebarOpen, setSidebarOpen } = useUI()

  if (!user) return null

  const unreadCount = notifications.filter(
    (n) => !n.isRead && (n.userId === user.id || n.targetRole === user.role)
  ).length

  const navItems = [
    {
      to: getDashboardPathForRole(user.role),
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['student', 'faculty', 'admin'],
    },
    {
      to: '/complaints',
      label: 'Complaints',
      icon: MessageSquareWarning,
      roles: ['student', 'faculty', 'admin'],
    },
    {
      to: '/resources',
      label: 'Resources & Bookings',
      icon: Boxes,
      roles: ['student', 'faculty', 'admin'],
    },
    {
      to: '/users',
      label: 'User Management',
      icon: Users,
      roles: ['admin'],
    },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
      roles: ['student', 'faculty', 'admin'],
    },
  ].filter((item) => item.roles.includes(user.role))

  const closeMobile = () => setSidebarOpen(false)

  return (
    <>
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'is-open' : ''}`}
        onClick={closeMobile}
        aria-hidden="true"
      />
      <aside
        className={`sidebar ${sidebarOpen ? 'is-open' : ''}`}
        aria-label="Sidebar navigation"
      >
        <div className="sidebar-brand">
          <div className="brand-mark" aria-hidden="true">
            C360
          </div>
          <div style={{ minInlineSize: 0, flex: 1 }}>
            <p className="brand-title">Campus360</p>
            <p className="brand-subtitle">Smart Campus Portal</p>
          </div>
          <button
            type="button"
            className="mobile-menu-btn icon-btn"
            style={{ background: 'transparent', borderColor: 'rgba(255,255,255,0.16)', color: '#fff' }}
            onClick={closeMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p className="sidebar-section-label">Workspace</p>
        <nav className="sidebar-nav" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === getDashboardPathForRole(user.role)}
                onClick={closeMobile}
                className="sidebar-link"
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge && (
                  <span className="sidebar-badge" aria-label={`${item.badge} unread`}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            )
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="avatar" aria-hidden="true">
              {getInitials(user.name)}
            </div>
            <div className="sidebar-user-meta">
              <p className="sidebar-user-name">{user.name}</p>
              <p className="sidebar-user-role">
                {user.role} • {user.department}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            style={{
              inlineSize: '100%',
              background: 'rgba(255,255,255,0.06)',
              borderColor: 'rgba(255,255,255,0.14)',
              color: '#f8fafc',
            }}
            onClick={logout}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
})
