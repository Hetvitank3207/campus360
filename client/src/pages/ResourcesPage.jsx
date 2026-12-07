import { useMemo, useState } from 'react'
import {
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
import { useAuth } from '../hooks/useAuth'
import { useCampusData } from '../hooks/useCampusData'
import { useUI } from '../hooks/useUI'
import { BOOKING_STATUSES, RESOURCE_TYPES } from '../data/mockData'
import { formatDateTime, hasBookingConflict } from '../utils/formatters'

const ITEMS_PER_PAGE = Number(import.meta.env.VITE_ITEMS_PER_PAGE) || 6

export default function ResourcesPage() {
  const { user } = useAuth()
  const {
    resources,
    bookings,
    addResource,
    updateResource,
    deleteResource,
    addBooking,
    updateBookingStatus,
  } = useCampusData()
  const { addToast } = useUI()

  const [tab, setTab] = useState('resources')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [bookingStatusFilter, setBookingStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const [bookModalOpen, setBookModalOpen] = useState(false)
  const [bookForm, setBookForm] = useState({
    resourceId: resources[0]?.id || '',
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

  const filteredResources = useMemo(() => {
    const q = search.trim().toLowerCase()
    return resources.filter((r) => {
      if (typeFilter !== 'All' && r.type !== typeFilter) return false
      if (q && !`${r.name} ${r.location} ${r.type}`.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [resources, typeFilter, search])

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase()
    return bookings.filter((b) => {
      if (user?.role === 'student' && b.userId !== user.id) return false
      if (bookingStatusFilter !== 'All' && b.status !== bookingStatusFilter) {
        return false
      }
      if (
        q &&
        !`${b.id} ${b.resourceName} ${b.userName} ${b.purpose}`
          .toLowerCase()
          .includes(q)
      ) {
        return false
      }
      return true
    })
  }, [bookings, bookingStatusFilter, search, user])

  const totalBookingPages = Math.max(
    1,
    Math.ceil(filteredBookings.length / ITEMS_PER_PAGE)
  )
  const safePage = Math.min(page, totalBookingPages)
  const pagedBookings = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filteredBookings.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredBookings, safePage])

  const liveConflict = useMemo(
    () =>
      hasBookingConflict(
        bookings,
        bookForm.resourceId,
        bookForm.startTime,
        bookForm.endTime
      ),
    [bookings, bookForm.resourceId, bookForm.startTime, bookForm.endTime]
  )

  const openBookFor = (resourceId) => {
    setBookForm((prev) => ({
      ...prev,
      resourceId,
    }))
    setBookModalOpen(true)
  }

  const handleBookSubmit = (e) => {
    e.preventDefault()
    const res = addBooking(bookForm, user)
    if (!res.ok) {
      addToast(res.error, 'danger')
      return
    }
    addToast(`Booking ${res.booking.id} submitted for approval.`, 'success')
    setBookForm((prev) => ({ ...prev, purpose: '' }))
    setBookModalOpen(false)
    setTab('bookings')
  }

  const handleCreateResource = (e) => {
    e.preventDefault()
    const created = addResource(resForm)
    addToast(`Resource "${created.name}" added.`, 'success')
    setResForm({
      name: '',
      type: 'Lab',
      location: '',
      capacity: 30,
      department: 'Computer Science',
    })
    setResModalOpen(false)
  }

  const handleBookingDecision = (bookingId, status) => {
    const res = updateBookingStatus(bookingId, status, user?.name)
    if (!res.ok) {
      addToast(res.error, 'danger')
      return
    }
    addToast(`Booking ${bookingId} marked as ${status}.`, 'success')
  }

  const canApprove = user?.role === 'admin' || user?.role === 'faculty'

  const bookingColumns = [
    {
      key: 'id',
      label: 'Booking',
      render: (row) => (
        <div>
          <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
            {row.id}
          </span>
          <p style={{ fontWeight: 600 }}>{row.resourceName}</p>
          <p style={{ fontSize: '0.77rem', color: 'var(--text-muted)' }}>
            {row.purpose}
          </p>
        </div>
      ),
    },
    {
      key: 'userName',
      label: 'Requested By',
      render: (row) => (
        <div>
          <p style={{ fontWeight: 600 }}>{row.userName}</p>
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
              onClick={() => handleBookingDecision(row.id, 'Approved')}
            >
              <Check size={14} aria-hidden="true" />
              Approve
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => handleBookingDecision(row.id, 'Rejected')}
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
            Browse available facilities, request time slots, and manage approvals.
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setBookModalOpen(true)}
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
          onClick={() => setTab('bookings')}
        >
          {user?.role === 'student' ? 'My Bookings' : 'Booking Queue'} (
          {filteredBookings.length})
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
                    : 'Search bookings by ID, resource, or requester...'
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

        {tab === 'resources' ? (
          <div className="card-body">
            {filteredResources.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>
                No resources match your search criteria.
              </p>
            ) : (
              <div className="cards-grid">
                {filteredResources.map((res) => (
                  <article
                    key={res.id}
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
                        onClick={() => openBookFor(res.id)}
                      >
                        Book Slot
                      </button>
                      {user?.role === 'admin' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              updateResource(res.id, {
                                availability: !res.availability,
                              })
                              addToast(
                                `${res.name} marked ${!res.availability ? 'available' : 'unavailable'}.`,
                                'info'
                              )
                            }}
                          >
                            {res.availability ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger)' }}
                            aria-label={`Delete ${res.name}`}
                            onClick={() => {
                              deleteResource(res.id)
                              addToast(`${res.name} removed.`, 'warning')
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
              rows={pagedBookings}
            />
            <Pagination
              currentPage={safePage}
              totalItems={filteredBookings.length}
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
                  <option key={r.id} value={r.id} disabled={!r.availability}>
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
                Conflict detected with approved booking {liveConflict.id} (
                {liveConflict.userName}). Choose another time slot.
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
              disabled={Boolean(liveConflict)}
            >
              Submit Booking Request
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
            <button type="submit" className="btn btn-primary">
              Save Resource
            </button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  )
}
