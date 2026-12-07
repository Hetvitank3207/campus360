import { memo } from 'react'

const STATUS_VARIANTS = {
  Open: 'badge-danger',
  Assigned: 'badge-info',
  'In Progress': 'badge-warning',
  Resolved: 'badge-success',
  Pending: 'badge-warning',
  Approved: 'badge-success',
  Rejected: 'badge-danger',
  Available: 'badge-success',
  Unavailable: 'badge-neutral',
  Active: 'badge-success',
  Inactive: 'badge-neutral',
}

const PRIORITY_VARIANTS = {
  Low: 'badge-neutral',
  Medium: 'badge-info',
  High: 'badge-warning',
  Critical: 'badge-danger',
}

const ROLE_VARIANTS = {
  student: 'badge-primary',
  faculty: 'badge-info',
  admin: 'badge-warning',
}

export const StatusBadge = memo(function StatusBadge({ status }) {
  const cls = STATUS_VARIANTS[status] || 'badge-neutral'
  return (
    <span className={`badge ${cls}`}>
      <span className="badge-dot" aria-hidden="true" />
      <span>{status}</span>
    </span>
  )
})

export const PriorityBadge = memo(function PriorityBadge({ priority }) {
  const cls = PRIORITY_VARIANTS[priority] || 'badge-neutral'
  return <span className={`badge ${cls}`}>{priority}</span>
})

export const RoleBadge = memo(function RoleBadge({ role }) {
  const cls = ROLE_VARIANTS[role] || 'badge-neutral'
  const label = role ? role.charAt(0).toUpperCase() + role.slice(1) : 'User'
  return <span className={`badge ${cls}`}>{label}</span>
})
