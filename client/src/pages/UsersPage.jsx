import { useMemo, useState } from 'react'
import { Search, UserCheck, UserX } from 'lucide-react'
import { RoleBadge, StatusBadge } from '../components/common/Badge'
import { Card } from '../components/common/Card'
import { DataTable } from '../components/common/DataTable'
import { Pagination } from '../components/common/Pagination'
import { AppLayout } from '../components/layout/AppLayout'
import { useAuth } from '../hooks/useAuth'
import { useCampusData } from '../hooks/useCampusData'
import { useUI } from '../hooks/useUI'
import { USER_ROLES } from '../data/mockData'
import { formatShortDate } from '../utils/formatters'

const ITEMS_PER_PAGE = Number(import.meta.env.VITE_ITEMS_PER_PAGE) || 6

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const { users, toggleUserStatus, updateUserRole } = useCampusData()
  const { addToast } = useUI()

  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return users.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false
      if (statusFilter === 'Active' && !u.isActive) return false
      if (statusFilter === 'Inactive' && u.isActive) return false
      if (
        q &&
        !`${u.name} ${u.email} ${u.department}`.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [users, roleFilter, statusFilter, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const pagedUsers = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE
    return filtered.slice(start, start + ITEMS_PER_PAGE)
  }, [filtered, safePage])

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
            disabled={row.id === currentUser?.id}
            onChange={(e) => {
              updateUserRole(row.id, e.target.value)
              addToast(`Updated ${row.name} role to ${e.target.value}.`, 'info')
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
          disabled={row.id === currentUser?.id}
          onClick={() => {
            toggleUserStatus(row.id)
            addToast(
              `${row.name} account ${row.isActive ? 'deactivated' : 'activated'}.`,
              row.isActive ? 'warning' : 'success'
            )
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

        <DataTable
          caption="Registered Campus360 users"
          columns={columns}
          rows={pagedUsers}
        />

        <Pagination
          currentPage={safePage}
          totalItems={filtered.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setPage}
        />
      </Card>
    </AppLayout>
  )
}
