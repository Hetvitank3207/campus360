import { useMemo, useState } from 'react'
import { Edit3, Plus, Search, Trash2 } from 'lucide-react'
import { PriorityBadge, StatusBadge } from '../components/common/Badge'
import { Card } from '../components/common/Card'
import { DataTable } from '../components/common/DataTable'
import { FormField } from '../components/common/FormField'
import { Modal } from '../components/common/Modal'
import { Pagination } from '../components/common/Pagination'
import { AppLayout } from '../components/layout/AppLayout'
import { useAuth } from '../hooks/useAuth'
import { useCampusData } from '../hooks/useCampusData'
import { useUI } from '../hooks/useUI'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  STAFF_MEMBERS,
} from '../data/mockData'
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
  const { complaints, addComplaint, updateComplaint, deleteComplaint } =
    useCampusData()
  const { addToast } = useUI()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [scopeMine, setScopeMine] = useState(user?.role === 'student')
  const [page, setPage] = useState(1)

  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState(EMPTY_FORM)

  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return complaints.filter((c) => {
      if (scopeMine && c.createdBy !== user?.id) return false
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false
      if (priorityFilter !== 'All' && c.priority !== priorityFilter) return false
      if (statusFilter !== 'All' && c.status !== statusFilter) return false
      if (
        q &&
        !`${c.id} ${c.title} ${c.location} ${c.createdByName} ${c.assignedTo}`
          .toLowerCase()
          .includes(q)
      ) {
        return false
      }
      return true
    })
  }, [
    complaints,
    scopeMine,
    user?.id,
    categoryFilter,
    priorityFilter,
    statusFilter,
    search,
  ])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filtered.slice(start, start + ITEMS_PER_PAGE)
  }, [filtered, safePage])

  const handleCreate = (e) => {
    e.preventDefault()
    const created = addComplaint(createForm, user)
    addToast(`Complaint ${created.id} submitted.`, 'success')
    setCreateForm(EMPTY_FORM)
    setCreateOpen(false)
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
      assignedTo: complaint.assignedTo || '',
    })
  }

  const handleUpdate = (e) => {
    e.preventDefault()
    updateComplaint(editing.id, editForm, user?.name)
    addToast(`Complaint ${editing.id} updated.`, 'success')
    setEditing(null)
  }

  const handleDelete = (complaint) => {
    deleteComplaint(complaint.id, user?.name)
    addToast(`Complaint ${complaint.id} removed.`, 'warning')
  }

  const canModify = (row) => {
    if (user?.role === 'admin') return true
    return row.createdBy === user?.id && row.status === 'Open'
  }

  const columns = [
    {
      key: 'id',
      label: 'Ticket',
      render: (row) => (
        <div>
          <span style={{ fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
            {row.id}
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
      key: 'assignedTo',
      label: 'Assigned Staff',
      render: (row) =>
        row.assignedTo || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>,
    },
    {
      key: 'createdAt',
      label: 'Reported',
      render: (row) => (
        <div>
          <p style={{ fontSize: '0.84rem' }}>{row.createdByName}</p>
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
                aria-label={`Edit ${row.id}`}
              >
                <Edit3 size={14} aria-hidden="true" />
                {user?.role === 'admin' ? 'Manage' : 'Edit'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => handleDelete(row)}
                aria-label={`Delete ${row.id}`}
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
            Filter tickets by category, priority, or status across campus blocks.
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

      <Card noBodyPadding>
        <div style={{ padding: '1rem 1.25rem', borderBlockEnd: '1px solid var(--border)' }}>
          <div className="toolbar">
            <div className="search-field">
              <Search size={16} className="search-icon" aria-hidden="true" />
              <input
                type="search"
                className="input"
                aria-label="Search complaints"
                placeholder="Search by ID, title, location, or staff..."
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

        <DataTable
          caption="Campus complaints queue"
          columns={columns}
          rows={pagedRows}
        />

        <Pagination
          currentPage={safePage}
          totalItems={filtered.length}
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
            <button type="submit" className="btn btn-primary">
              Submit Complaint
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Manage ${editing.id}` : 'Manage Complaint'}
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
                      value={editForm.assignedTo}
                      onChange={(e) =>
                        setEditForm({ ...editForm, assignedTo: e.target.value })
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
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AppLayout>
  )
}
