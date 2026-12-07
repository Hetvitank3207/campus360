import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  Check,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { StatusBadge } from '../components/common/Badge'
import { Card } from '../components/common/Card'
import { DataTable } from '../components/common/DataTable'
import { FormField } from '../components/common/FormField'
import { Modal } from '../components/common/Modal'
import { Pagination } from '../components/common/Pagination'
import { AppLayout } from '../components/layout/AppLayout'
import { BOOKING_STATUSES, RESOURCE_TYPES } from '../data/mockData'
import { useAuth } from '../hooks/useAuth'
import { useCampusData } from '../hooks/useCampusData'
import { useUI } from '../hooks/useUI'
import { bookingsApi, resourcesApi } from '../services/api'
import { formatDateTime } from '../utils/formatters'

const ITEMS_PER_PAGE = Number(import.meta.env.VITE_ITEMS_PER_PAGE) || 6

export default function ResourcesPage() {
  const { user } = useAuth()
  const { scheduleNotificationSync } = useCampusData()
  const { addToast } = useUI()

  const [tab, setTab] = useState('resources')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const [resources, setResources] = useState([])
  const [bookings, setBookings] = useState([])
  const [totalBookings, setTotalBookings] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const [bookModalOpen, setBookModalOpen] = useState(false)
  const [bookForm, setBookForm] = useState({
    resourceId: '',
    startTime: '2026-12-08T14:00',
    endTime: '2026-12-08T16:00',
    purpose: '',
  })

  const [resModalOpen, setResModalOpen] = useState(false)
  const [resForm, setResForm] = useState({
    name: '',
    type: 'Lab',
    location: '',
    capacity: 30,
    department: 'Computer Science',
  })

  const fetchResources = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await resourcesApi.list({
        limit: 100,
        search: tab === 'resources' ? search.trim() : '',
        type: typeFilter,
      })
      const items = res.data || []
      setResources(items)
      setBookForm((prev) => ({
        ...prev,
        resourceId: prev.resourceId || items[0]?._id || '',
      }))
    } catch (err) {
      setError(err.message || 'Failed to load resources.')
    } finally {
      setLoading(false)
    }
  }, [search, typeFilter, tab])

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await bookingsApi.list({
        page,
        limit: ITEMS_PER_PAGE,
        status: bookingStatusFilter,
        search: tab === 'bookings' ? search.trim() : '',
      })
      setBookings(res.data || [])
      setTotalBookings(res.pagination?.total ?? 0)
    } catch (err) {
      setError(err.message || 'Failed to load bookings.')
    } finally {
      setLoading(false)
    }
  }, [page, bookingStatusFilter, search, tab])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (tab === 'resources') {
        fetchResources()
      } else {
        fetchBookings()
      }
    }, 180)
    return () => window.clearTimeout(timer)
  }, [tab, fetchResources, fetchBookings])

  const liveConflict = useMemo(() => {
    if (!bookForm.resourceId || !bookForm.startTime || !bookForm.endTime) {
      return null
    }
    const start = new Date(bookForm.startTime).getTime()
    const end = new Date(bookForm.endTime).getTime()
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return null

    return (
      bookings.find((b) => {
        const resId = b.resourceId?._id || b.resourceId
        if (resId !== bookForm.resourceId || b.status !== 'Approved') {
          return false
        }
        const bStart = new Date(b.startTime).getTime()
        const bEnd = new Date(b.endTime).getTime()
        return start < bEnd && end > bStart
      }) || null
    )
  }, [bookings, bookForm.resourceId, bookForm.startTime, bookForm.endTime])

  const openBookFor = (resourceId) => {
    setBookForm((prev) => ({ ...prev, resourceId }))
    setBookModalOpen(true)
  }

  const handleBookSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await bookingsApi.create(bookForm)
      addToast(
        `Booking ${res.data.bookingCode} submitted for approval.`,
        'success'
      )
      setBookForm((prev) => ({ ...prev, purpose: '' }))
      setBookModalOpen(false)
      setTab('bookings')
      await fetchBookings()
      scheduleNotificationSync()
    } catch (err) {
      addToast(err.message || 'Booking request failed.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreateResource = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await resourcesApi.create(resForm)
      addToast(`Resource "${res.data.name}" added.`, 'success')
      setResForm({
        name: '',
        type: 'Lab',
        location: '',
        capacity: 30,
        department: 'Computer Science',
      })
      setResModalOpen(false)
      await fetchResources()
    } catch (err) {
      addToast(err.message || 'Failed to add resource.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBookingDecision = async (bookingId, bookingCode, status) => {
    try {
      await bookingsApi.updateStatus(bookingId, status)
      addToast(`Booking ${bookingCode} marked as ${status}.`, 'success')
      await fetchBookings()
      scheduleNotificationSync()
    } catch (err) {
      addToast(err.message || 'Could not update booking.', 'danger')
    }
  }

  const canApprove = user?.role === 'admin' || user?.role === 'faculty'

  const bookingColumns = [
    {
      key: 'bookingCode',
      label: 'Booking',
      render: (row) => (
        <div>
          <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
            {row.bookingCode}
          </span>
          <p style={{ fontWeight: 600 }}>
            {row.resourceId?.name || 'Campus Resource'}
          </p>
          <p style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
            {row.purpose}
          </p>
        </div>
      ),
    },
    {
      key: 'userId',
      label: 'Requested By',
      render: (row) => (
        <div>
          <p style={{ fontWeight: 600 }}>{row.userId?.name || 'User'}</p>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {row.department}
          </p>
        </div>
      ),
    },
    {
      key: 'slot',
      label: 'Time Slot',
      render: (row) => (
        <span style={{ fontSize: '0.84rem' }}>
          {formatDateTime(row.startTime)} → {formatDateTime(row.endTime)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) =>
        canApprove && row.status === 'Pending' ? (
          <div className="toolbar">
            <button
              type="button"
              className="btn btn-success btn-sm"
              onClick={() =>
                handleBookingDecision(row._id, row.bookingCode, 'Approved')
              }
            >
              <Check size={14} aria-hidden="true" />
              Approve
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() =>
                handleBookingDecision(row._id, row.bookingCode, 'Rejected')
              }
            >
              <X size={14} aria-hidden="true" />
              Reject
            </button>
          </div>
        ) : (
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {row.status === 'Pending' ? 'Awaiting review' : 'Finalized'}
          </span>
        ),
    },
  ]

  return (
    <AppLayout
      title="Resource & Booking Management"
      subtitle="Reserve labs, classrooms, projectors, and equipment without conflicts"
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">Campus Resources & Bookings</h1>
          <p className="page-lead">
            Browse available facilities, request time slots, and prevent
            overlapping bookings.
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setBookModalOpen(true)}
            disabled={resources.length === 0}
          >
            <CalendarPlus size={16} aria-hidden="true" />
            Book Resource
          </button>
          {user?.role === 'admin' && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setResModalOpen(true)}
            >
              <Plus size={16} aria-hidden="true" />
              Add Resource
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="alert-banner danger" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={tab === 'resources' ? fetchResources : fetchBookings}
          >
            Retry
          </button>
        </div>
      )}

      <div className="toolbar" role="tablist" aria-label="Resource view switch">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'resources'}
          className={`btn ${tab === 'resources' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setTab('resources')}
        >
          Campus Resources ({resources.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bookings'}
          className={`btn ${tab === 'bookings' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => {
            setPage(1)
            setTab('bookings')
          }}
        >
          {user?.role === 'student' ? 'My Bookings' : 'Booking Queue'} (
          {totalBookings})
        </button>
      </div>

      <Card noBodyPadding>
        <div style={{ padding: '1rem 1.25rem', borderBlockEnd: '1px solid var(--border)' }}>
          <div className="toolbar">
            <div className="search-field">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="input"
                aria-label="Search resources or bookings"
                placeholder={
                  tab === 'resources'
                    ? 'Search by resource name, type, or location...'
                    : 'Search bookings by code, resource, or purpose...'
                }
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>

            {tab === 'resources' ? (
              <select
                className="select"
                style={{ inlineSize: 'auto', minInlineSize: '150px' }}
                aria-label="Filter by resource type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All Resource Types</option>
                {RESOURCE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            ) : (
              <select
                className="select"
                style={{ inlineSize: 'auto', minInlineSize: '150px' }}
                aria-label="Filter by booking status"
                value={bookingStatusFilter}
                onChange={(e) => {
                  setBookingStatusFilter(e.target.value)
                  setPage(1)
                }}
              >
                <option value="All">All Statuses</option>
                {BOOKING_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading {tab}...
          </div>
        ) : tab === 'resources' ? (
          <div className="card-body">
            {resources.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>
                No resources match your search criteria.
              </p>
            ) : (
              <div className="cards-grid">
                {resources.map((res) => (
                  <article
                    key={res._id}
                    className="card"
                    style={{ padding: '1.1rem', gap: '0.75rem' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '0.5rem',
                      }}
                    >
                      <div>
                        <span className="badge badge-primary">{res.type}</span>
                        <h2
                          style={{
                            fontSize: '1.02rem',
                            fontWeight: 700,
                            marginBlockStart: '0.45rem',
                          }}
                        >
                          {res.name}
                        </h2>
                      </div>
                      <StatusBadge
                        status={res.availability ? 'Available' : 'Unavailable'}
                      />
                    </div>

                    <p
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                      }}
                    >
                      <MapPin size={14} aria-hidden="true" />
                      {res.location} • Capacity {res.capacity}
                    </p>

                    <div className="toolbar" style={{ marginBlockStart: 'auto' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!res.availability}
                        onClick={() => openBookFor(res._id)}
                      >
                        Book Slot
                      </button>
                      {user?.role === 'admin' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={async () => {
                              try {
                                await resourcesApi.update(res._id, {
                                  availability: !res.availability,
                                })
                                addToast(
                                  `${res.name} marked ${!res.availability ? 'available' : 'unavailable'}.`,
                                  'info'
                                )
                                fetchResources()
                              } catch (err) {
                                addToast(err.message, 'danger')
                              }
                            }}
                          >
                            {res.availability ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger)' }}
                            aria-label={`Delete ${res.name}`}
                            onClick={async () => {
                              try {
                                await resourcesApi.remove(res._id)
                                addToast(`${res.name} removed.`, 'warning')
                                fetchResources()
                              } catch (err) {
                                addToast(err.message, 'danger')
                              }
                            }}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <DataTable
              caption="Resource booking requests and approvals"
              columns={bookingColumns}
              rows={bookings}
              rowKey="_id"
            />
            <Pagination
              currentPage={page}
              totalItems={totalBookings}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={setPage}
            />
          </>
        )}
      </Card>

      <Modal
        isOpen={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        title="Book Campus Resource"
      >
        <form onSubmit={handleBookSubmit} className="form-grid">
          <FormField label="Select Resource" required>
            {(props) => (
              <select
                {...props}
                className="select"
                autoFocus
                value={bookForm.resourceId}
                onChange={(e) =>
                  setBookForm({ ...bookForm, resourceId: e.target.value })
                }
              >
                {resources.map((r) => (
                  <option key={r._id} value={r._id} disabled={!r.availability}>
                    {r.name} ({r.type}) {!r.availability ? '— Unavailable' : ''}
                  </option>
                ))}
              </select>
            )}
          </FormField>

          <div className="form-row-2">
            <FormField label="Start Time" required>
              {(props) => (
                <input
                  {...props}
                  type="datetime-local"
                  className="input"
                  value={bookForm.startTime}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, startTime: e.target.value })
                  }
                />
              )}
            </FormField>

            <FormField label="End Time" required>
              {(props) => (
                <input
                  {...props}
                  type="datetime-local"
                  className="input"
                  value={bookForm.endTime}
                  onChange={(e) =>
                    setBookForm({ ...bookForm, endTime: e.target.value })
                  }
                />
              )}
            </FormField>
          </div>

          {liveConflict && (
            <div className="alert-banner warning" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>
                Conflict detected with approved booking {liveConflict.bookingCode}.
                Choose another time slot.
              </span>
            </div>
          )}

          <FormField label="Purpose / Session Details" required>
            {(props) => (
              <textarea
                {...props}
                className="textarea"
                placeholder="e.g. Capstone project testing or IEEE seminar"
                value={bookForm.purpose}
                onChange={(e) =>
                  setBookForm({ ...bookForm, purpose: e.target.value })
                }
              />
            )}
          </FormField>

          <div className="modal-foot">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setBookModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || Boolean(liveConflict)}
            >
              {submitting ? 'Submitting...' : 'Submit Booking Request'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={resModalOpen}
        onClose={() => setResModalOpen(false)}
        title="Add New Campus Resource"
      >
        <form onSubmit={handleCreateResource} className="form-grid">
          <FormField label="Resource Name" required>
            {(props) => (
              <input
                {...props}
                type="text"
                className="input"
                autoFocus
                placeholder="e.g. Robotics Prototyping Lab"
                value={resForm.name}
                onChange={(e) => setResForm({ ...resForm, name: e.target.value })}
              />
            )}
          </FormField>

          <div className="form-row-2">
            <FormField label="Type" required>
              {(props) => (
                <select
                  {...props}
                  className="select"
                  value={resForm.type}
                  onChange={(e) =>
                    setResForm({ ...resForm, type: e.target.value })
                  }
                >
                  {RESOURCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField label="Capacity / Units" required>
              {(props) => (
                <input
                  {...props}
                  type="number"
                  min={1}
                  className="input"
                  value={resForm.capacity}
                  onChange={(e) =>
                    setResForm({ ...resForm, capacity: e.target.value })
                  }
                />
              )}
            </FormField>
          </div>

          <FormField label="Location" required>
            {(props) => (
              <input
                {...props}
                type="text"
                className="input"
                placeholder="e.g. Block C, 1st Floor"
                value={resForm.location}
                onChange={(e) =>
                  setResForm({ ...resForm, location: e.target.value })
                }
              />
            )}
          </FormField>

          <div className="modal-foot">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setResModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Resource'}
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  )
}
