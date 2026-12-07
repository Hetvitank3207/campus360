import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Search, UserCheck, UserX } from 'lucide-react'
import { RoleBadge, StatusBadge } from '../components/common/Badge'
import { Card } from '../components/common/Card'
import { DataTable } from '../components/common/DataTable'
import { Pagination } from '../components/common/Pagination'
import { AppLayout } from '../components/layout/AppLayout'
import { USER_ROLES } from '../data/mockData'
import { useAuth } from '../hooks/useAuth'
import { useUI } from '../hooks/useUI'
import { usersApi } from '../services/api'
import { formatShortDate } from '../utils/formatters'

const ITEMS_PER_PAGE = Number(import.meta.env.VITE_ITEMS_PER_PAGE) || 6

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const { addToast } = useUI()

  const [users, setUsers] = useState([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const isActiveParam =
        statusFilter === 'Active'
          ? 'true'
          : statusFilter === 'Inactive'
            ? 'false'
            : undefined

      const res = await usersApi.list({
        page,
        limit: ITEMS_PER_PAGE,
        search: search.trim(),
        role: roleFilter,
        isActive: isActiveParam,
      })
      setUsers(res.data || [])
      setTotalItems(res.pagination?.total ?? 0)
    } catch (err) {
      setError(err.message || 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }, [page, search, roleFilter, statusFilter])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchUsers()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [fetchUsers])

  const currentUserId = currentUser?.id || currentUser?._id

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (row) => (
        <div>
          <p style={{ fontWeight: 700 }}>{row.name}</p>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {row.email}
          </p>
        </div>
      ),
    },
    { key: 'department', label: 'Department' },
    {
      key: 'role',
      label: 'Role',
      render: (row) => (
        <div className="toolbar">
          <RoleBadge role={row.role} />
          <select
            className="select"
            style={{ inlineSize: 'auto', minBlockSize: '30px', padding: '0.2rem 0.5rem' }}
            aria-label={`Change role for ${row.name}`}
            value={row.role}
            disabled={row._id === currentUserId}
            onChange={async (e) => {
              const nextRole = e.target.value
              try {
                await usersApi.updateRole(row._id, nextRole)
                addToast(`Updated ${row.name} role to ${nextRole}.`, 'info')
                fetchUsers()
              } catch (err) {
                addToast(err.message, 'danger')
              }
            }}
          >
            {USER_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Account Status',
      render: (row) => (
        <StatusBadge status={row.isActive ? 'Active' : 'Inactive'} />
      ),
    },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (row) => formatShortDate(row.createdAt),
    },
    {
      key: 'actions',
      label: 'Access Control',
      render: (row) => (
        <button
          type="button"
          className={`btn btn-sm ${row.isActive ? 'btn-secondary' : 'btn-success'}`}
          disabled={row._id === currentUserId}
          onClick={async () => {
            try {
              await usersApi.toggleStatus(row._id, !row.isActive)
              addToast(
                `${row.name} account ${row.isActive ? 'deactivated' : 'activated'}.`,
                row.isActive ? 'warning' : 'success'
              )
              fetchUsers()
            } catch (err) {
              addToast(err.message, 'danger')
            }
          }}
        >
          {row.isActive ? (
            <>
              <UserX size={14} aria-hidden="true" />
              Deactivate
            </>
          ) : (
            <>
              <UserCheck size={14} aria-hidden="true" />
              Activate
            </>
          )}
        </button>
      ),
    },
  ]

  return (
    <AppLayout
      title="User Management"
      subtitle="Administer student, faculty, and staff accounts and role permissions"
    >
      <div className="page-header">
        <div>
          <h1 className="page-h1">Campus Directory & Access</h1>
          <p className="page-lead">
            Search users, filter by role or status, and activate/deactivate
            accounts.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert-banner danger" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span style={{ flex: 1 }}>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={fetchUsers}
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
                aria-label="Search users"
                placeholder="Search by name, email, or department..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>

            <select
              className="select"
              style={{ inlineSize: 'auto', minInlineSize: '130px' }}
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="All">All Roles</option>
              {USER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </option>
              ))}
            </select>

            <select
              className="select"
              style={{ inlineSize: 'auto', minInlineSize: '135px' }}
              aria-label="Filter by account status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading users...
          </div>
        ) : (
          <DataTable
            caption="Registered Campus360 users"
            columns={columns}
            rows={users}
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
    </AppLayout>
  )
}
