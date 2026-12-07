export function formatDateTime(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function formatShortDate(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U'
}

export function getDashboardPathForRole(role) {
  if (role === 'admin') return '/admin'
  if (role === 'faculty') return '/faculty'
  return '/student'
}

export function hasBookingConflict(
  bookings,
  resourceId,
  startTime,
  endTime,
  excludeBookingId = null
) {
  const start = new Date(startTime).getTime()
  const end = new Date(endTime).getTime()
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return null
  }

  return (
    bookings.find((b) => {
      if (b.id === excludeBookingId) return false
      if (b.resourceId !== resourceId) return false
      if (b.status !== 'Approved') return false
      const bStart = new Date(b.startTime).getTime()
      const bEnd = new Date(b.endTime).getTime()
      return start < bEnd && end > bStart
    }) || null
  )
}
