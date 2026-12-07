import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Edit3, Plus, Search, Trash2 } from 'lucide-react'
import { PriorityBadge, StatusBadge } from '../components/common/Badge'
import { Card } from '../components/common/Card'
import { DataTable } from '../components/common/DataTable'
import { FormField } from '../components/common/FormField'
import { Modal } from '../components/common/Modal'
import { Pagination } from '../components/common/Pagination'
import { AppLayout } from '../components/layout/AppLayout'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  STAFF_MEMBERS,
} from '../data/mockData'
import { useAuth } from '../hooks/useAuth'
import { useCampusData } from '../hooks/useCampusData'
import { useUI } from '../hooks/useUI'
import { complaintsApi } from '../services/api'
import { formatShortDate } from '../utils/formatters'

const ITEMS_PER_PAGE = Number(import.meta.env.VITE_ITEMS_PER_PAGE) || 6

const EMPTY_FORM = {
  title: '',
  description: '',
  category: 'Electricity',
  priority: 'Medium',
  location: '',
}

export default function ComplaintsPage() {
  const { user } = useAuth()
  const { scheduleNotificationSync } = useCampusData()
  const { addToast } = useUI()

  const [complaints, setComplaints] = useState([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [scopeMine, setScopeMine] = useState(user?.role === 'student')
  const [page, setPage] = useState(1)

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)

  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(null)

  const fetchComplaints = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await complaintsApi.list({
        page,
        limit: ITEMS_PER_PAGE,
        search: search.trim(),
        category: categoryFilter,
        priority: priorityFilter,
        status: statusFilter,
        mine: scopeMine ? 'true' : undefined,
      })
      setComplaints(res.data || [])
      setTotalItems(res.pagination?.total ?? 0)
    } catch (err) {
      setError(err.message || 'Failed to load complaints.')
    } finally {
      setLoading(false)
    }
  }, [page, search, categoryFilter, priorityFilter, statusFilter, scopeMine])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchComplaints()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [fetchComplaints])

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await complaintsApi.create(createForm)
      const created = res.data
      addToast(
        `Complaint ${created.ticketCode || created._id} submitted.`,
        'success'
      )
      setCreateForm(EMPTY_FORM)
      setCreateOpen(false)
      setPage(1)
      await fetchComplaints()
      scheduleNotificationSync()
    } catch (err) {
      addToast(err.message || 'Failed to create complaint.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (complaint) => {
    setEditing(complaint)
    setEditForm({
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      priority: complaint.priority,
      location: complaint.location,
      status: complaint.status,
      assignedStaffName: complaint.assignedStaffName || '',
    })
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await complaintsApi.update(editing._id, editForm)
      addToast(`Complaint ${editing.ticketCode} updated.`, 'success')
      setEditing(null)
      await fetchComplaints()
      scheduleNotificationSync()
    } catch (err) {
      addToast(err.message || 'Failed to update complaint.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (complaint) => {
    try {
      await complaintsApi.remove(complaint._id)
      addToast(`Complaint ${complaint.ticketCode} deleted.`, 'warning')
      await fetchComplaints()
    } catch (err) {
      addToast(err.message || 'Failed to delete complaint.', 'danger')
    }
  }

  const canModify = (row) => {
    if (user?.role === 'admin') return true
    const creatorId = row.createdBy?._id || row.createdBy
    return creatorId === (user?.id || user?._id) && row.status === 'Open'
  }

  const columns = [
    {
      key: 'ticketCode',
      label: 'Ticket',
      render: (row) => (
        <div>
          <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
            {row.ticketCode}
          </span>
          <p style={{ fontSize: '0.84rem', fontWeight: 600, marginBlockStart: '0.1rem' }}>
            {row.title}
          </p>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {row.location}
          </p>
        </div>
      ),
    },
    { key: 'category', label: 'Category' },
    {
      key: 'priority',
      label: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'assignedStaffName',
      label: 'Assigned Staff',
      render: (row) =>
        row.assignedStaffName || (
          <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>
        ),
    },
    {
      key: 'createdAt',
      label: 'Reported',
      render: (row) => (
        <div>
          <p style={{ fontSize: '0.84rem' }}>{row.createdBy?.name || 'User'}</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {formatShortDate(row.createdAt)}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="toolbar">
          {canModify(row) ? (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => openEdit(row)}
                aria-label={`Edit ${row.ticketCode}`}
              >
                <Edit3 size={14} aria-hidden="true" />
                {user?.role === 'admin' ? 'Manage' : 'Edit'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => handleDelete(row)}
                aria-label={`Delete ${row.ticketCode}`}
                style={{ color: 'var(--danger)' }}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </>
          ) : (
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Read-only
            </span>
          )}
        </div>
      ),
    },
  ]

  return (
    <AppLayout
      title="Complaint Management"
      subtitle="Report campus issues, assign maintenance staff, and track resolution"
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">Campus Complaints</h1>
          <p className="page-lead">
            Server-side search, filtering, and pagination connected to MongoDB.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={16} aria-hidden="true" />
          Report Complaint
        </button>
      </div>

      {error && (
        <div className="alert-banner danger" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={fetchComplaints}
          >
            Retry
          </button>
        </div>
      )}

      <Card noBodyPadding>
        <div style={{ padding: '1rem 1.25rem', borderBlockEnd: '1px solid var(--border)' }}>
          <div className="toolbar">
            <div className="search-field">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="input"
                aria-label="Search complaints"
                placeholder="Search by ticket code, title, location, or staff..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>

            <select
              className="select"
              style={{ inlineSize: 'auto', minInlineSize: '140px' }}
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="All">All Categories</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ inlineSize: 'auto', minInlineSize: '130px' }}
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="All">All Priorities</option>
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ inlineSize: 'auto', minInlineSize: '135px' }}
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="All">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            {user?.role !== 'admin' && (
              <button
                type="button"
                className={`btn btn-sm ${scopeMine ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => {
                  setScopeMine((prev) => !prev)
                  setPage(1)
                }}
              >
                {scopeMine ? 'Showing: My Tickets' : 'Showing: All Campus'}
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading complaints...
          </div>
        ) : (
          <DataTable
            caption="Campus complaints queue"
            columns={columns}
            rows={complaints}
            rowKey="_id"
          />
        )}

        <Pagination
          currentPage={page}
          totalItems={totalItems}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setPage}
        />
      </Card>

      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Report a Campus Complaint"
      >
        <form onSubmit={handleCreate} className="form-grid">
          <FormField label="Issue Title" required>
            {(props) => (
              <input
                {...props}
                type="text"
                className="input"
                autoFocus
                placeholder="e.g. Wi-Fi down in Block C Lab"
                value={createForm.title}
                onChange={(e) =>
                  setCreateForm({ ...createForm, title: e.target.value })
                }
              />
            )}
          </FormField>

          <div className="form-row-2">
            <FormField label="Category" required>
              {(props) => (
                <select
                  {...props}
                  className="select"
                  value={createForm.category}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, category: e.target.value })
                  }
                >
                  {COMPLAINT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField label="Priority" required>
              {(props) => (
                <select
                  {...props}
                  className="select"
                  value={createForm.priority}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, priority: e.target.value })
                  }
                >
                  {COMPLAINT_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          </div>

          <FormField label="Location / Room" required>
            {(props) => (
              <input
                {...props}
                type="text"
                className="input"
                placeholder="e.g. Academic Block B, Room 204"
                value={createForm.location}
                onChange={(e) =>
                  setCreateForm({ ...createForm, location: e.target.value })
                }
              />
            )}
          </FormField>

          <FormField label="Description" required>
            {(props) => (
              <textarea
                {...props}
                className="textarea"
                placeholder="Describe the issue clearly..."
                value={createForm.description}
                onChange={(e) =>
                  setCreateForm({ ...createForm, description: e.target.value })
                }
              />
            )}
          </FormField>

          <div className="modal-foot">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Manage ${editing.ticketCode}` : 'Manage Complaint'}
      >
        {editForm && (
          <form onSubmit={handleUpdate} className="form-grid">
            <FormField label="Title" required>
              {(props) => (
                <input
                  {...props}
                  type="text"
                  className="input"
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm({ ...editForm, title: e.target.value })
                  }
                />
              )}
            </FormField>

            <div className="form-row-2">
              <FormField label="Category" required>
                {(props) => (
                  <select
                    {...props}
                    className="select"
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category: e.target.value })
                    }
                  >
                    {COMPLAINT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>

              <FormField label="Priority" required>
                {(props) => (
                  <select
                    {...props}
                    className="select"
                    value={editForm.priority}
                    onChange={(e) =>
                      setEditForm({ ...editForm, priority: e.target.value })
                    }
                  >
                    {COMPLAINT_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            </div>

            {user?.role === 'admin' && (
              <div className="form-row-2">
                <FormField label="Status" required>
                  {(props) => (
                    <select
                      {...props}
                      className="select"
                      value={editForm.status}
                      onChange={(e) =>
                        setEditForm({ ...editForm, status: e.target.value })
                      }
                    >
                      {COMPLAINT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>

                <FormField label="Assign to Staff">
                  {(props) => (
                    <select
                      {...props}
                      className="select"
                      value={editForm.assignedStaffName}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          assignedStaffName: e.target.value,
                        })
                      }
                    >
                      <option value="">Unassigned</option>
                      {STAFF_MEMBERS.map((staff) => (
                        <option key={staff.id} value={staff.name}>
                          {staff.name}
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>
              </div>
            )}

            <FormField label="Location" required>
              {(props) => (
                <input
                  {...props}
                  type="text"
                  className="input"
                  value={editForm.location}
                  onChange={(e) =>
                    setEditForm({ ...editForm, location: e.target.value })
                  }
                />
              )}
            </FormField>

            <FormField label="Description" required>
              {(props) => (
                <textarea
                  {...props}
                  className="textarea"
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({ ...editForm, description: e.target.value })
                  }
                />
              )}
            </FormField>

            <div className="modal-foot">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  )
}
