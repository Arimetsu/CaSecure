import { useEffect, useState } from 'react'
import PageTransition from '../../components/common/PageTransition'
import SkeletonTable from '../../components/common/SkeletonTable'
import { getUsers, toggleUserStatus, updateUserRole } from '../../services/adminService'
import { formatApiError } from '../../services/api'
import { FiSearch, FiMoreVertical, FiUserCheck, FiUsers } from 'react-icons/fi'

function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  // Pagination and Filtering
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  // Stats
  const [allUsersCount, setAllUsersCount] = useState(0)
  const [activeUsersCount, setActiveUsersCount] = useState(0)

  // Actions Dropdown
  const [activeDropdown, setActiveDropdown] = useState(null)

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      // Get all users count (no filter)
      const allRes = await getUsers({ size: 1 })
      setAllUsersCount(allRes?.totalElements || 0)

      // Get active users count
      const activeRes = await getUsers({ isActive: true, size: 1 })
      setActiveUsersCount(activeRes?.totalElements || 0)

      const params = {
        page,
        size: 10
      }
      if (searchTerm) params.searchTerm = searchTerm
      if (roleFilter) params.role = roleFilter
      if (statusFilter !== '') params.isActive = statusFilter === 'true'

      const data = await getUsers(params)
      setUsers(data?.content || [])
      setTotalPages(data?.totalPages || 1)
    } catch (err) {
      setError(formatApiError(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [page, searchTerm, roleFilter, statusFilter])

  const handlePromoteRole = async (id, newRole) => {
    try {
      await updateUserRole(id, newRole)
      loadData()
    } catch (err) {
      setError(formatApiError(err))
    }
    setActiveDropdown(null)
  }

  const handleToggleStatus = async (id, currentStatus) => {
    try {
      await toggleUserStatus(id, !currentStatus)
      loadData()
    } catch (err) {
      setError(formatApiError(err))
    }
    setActiveDropdown(null)
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never'
    return new Date(dateStr).toLocaleString()
  }

  return (
    <PageTransition>
      <section className="panel">
        <div className="panel-heading" style={{ marginBottom: '1.5rem' }}>
          <span className="section-label">Admin Panel</span>
          <h3>User Management</h3>
        </div>

        <div className="stats-grid" style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="stat-card" style={{ flex: 1, padding: '1.5rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: '#dbeafe', padding: '1rem', borderRadius: '50%' }}>
              <FiUsers size={28} color="#3b82f6" />
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>All Users</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#0f172a' }}>{allUsersCount}</div>
            </div>
          </div>
          <div className="stat-card" style={{ flex: 1, padding: '1.5rem', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ background: '#d1fae5', padding: '1rem', borderRadius: '50%' }}>
              <FiUserCheck size={28} color="#10b981" />
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active Users</div>
              <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#0f172a' }}>{activeUsersCount}</div>
            </div>
          </div>
        </div>

        <div className="filters-bar" style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: '300px' }}>
            <FiSearch style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input 
              type="text" 
              placeholder="Search by name or email..." 
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setPage(0); }}
              style={{ width: '100%', padding: '0.75rem', paddingLeft: '2.5rem', border: '1px solid #e2e8f0', borderRadius: '6px' }}
            />
          </div>
          <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(0); }} style={{ padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
            <option value="">All Roles</option>
            <option value="REPORTER">Reporter</option>
            <option value="CASE_MANAGER">Case Manager</option>
            <option value="ADMIN">Admin</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} style={{ padding: '0.75rem', border: '1px solid #e2e8f0', borderRadius: '6px' }}>
            <option value="">All Status</option>
            <option value="true">Active</option>
            <option value="false">Deactivated</option>
          </select>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        {loading ? (
          <SkeletonTable rows={10} />
        ) : (
          <>
            <div className="table-shell" style={{ overflow: 'visible' }}>
              <div className="table-head" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr auto', gap: '1rem', padding: '1rem', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', fontWeight: 'bold', color: '#64748b', fontSize: '0.85rem', textTransform: 'uppercase' }}>
                <span>Name</span>
                <span>Role</span>
                <span>Status</span>
                <span>Last Login</span>
                <span>Actions</span>
              </div>
              {users.map((user, index) => (
                <div className="table-row" key={`${user.id}-${index}`} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.5fr auto', gap: '1rem', padding: '1rem', borderBottom: '1px solid #e2e8f0', alignItems: 'center', position: 'relative' }}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontWeight: '600', color: '#0f172a' }}>{user.username}</span>
                    <span style={{ fontSize: '0.85rem', color: '#64748b' }}>{user.email}</span>
                  </div>
                  <span style={{ fontSize: '0.9rem', color: '#475569', fontWeight: '500' }}>{user.roles?.map(r => r.name).join(', ') || 'REPORTER'}</span>
                  <span>
                    {user.isActive ? 
                      <span style={{ color: '#047857', background: '#d1fae5', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '600' }}>Active</span> : 
                      <span style={{ color: '#b91c1c', background: '#fee2e2', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: '600' }}>Deactivated</span>
                    }
                  </span>
                  <span style={{ fontSize: '0.9rem', color: '#475569' }}>{formatDate(user.lastLoginAt || user.createdAt)}</span>
                  <span className="row-actions" style={{ position: 'relative', textAlign: 'right' }}>
                    <button 
                      type="button" 
                      className="ghost-button" 
                      style={{ padding: '0.5rem', background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748b' }}
                      onClick={() => setActiveDropdown(activeDropdown === user.id ? null : user.id)}
                    >
                      <FiMoreVertical size={20} />
                    </button>
                    {activeDropdown === user.id && (
                      <div className="dropdown-menu" style={{ position: 'absolute', right: '0', top: '100%', background: 'white', border: '1px solid #e2e8f0', borderRadius: '6px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', zIndex: 50, minWidth: '180px', overflow: 'hidden' }}>
                        <div style={{ padding: '0.5rem 0.75rem', fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 'bold', borderBottom: '1px solid #f1f5f9' }}>Change Role</div>
                        {['REPORTER', 'CASE_MANAGER', 'ADMIN'].map((role) => {
                          const currentRole = user.roles?.[0]?.name || 'REPORTER'
                          const isCurrent = currentRole === role
                          return (
                            <button 
                              key={role}
                              type="button" 
                              style={{ 
                                display: 'block', 
                                width: '100%', 
                                textAlign: 'left', 
                                padding: '0.5rem 0.75rem', 
                                border: 'none', 
                                background: isCurrent ? '#dbeafe' : 'transparent', 
                                cursor: isCurrent ? 'default' : 'pointer', 
                                fontSize: '0.85rem', 
                                color: isCurrent ? '#1d4ed8' : '#334155',
                                fontWeight: isCurrent ? '600' : '400'
                              }}
                              disabled={isCurrent}
                              onMouseOver={(e) => !isCurrent && (e.target.style.background = '#f8fafc')}
                              onMouseOut={(e) => !isCurrent && (e.target.style.background = 'transparent')}
                              onClick={() => handlePromoteRole(user.id, role)}
                            >
                              {role.replace('_', ' ')}
                              {isCurrent && ' ✓'}
                            </button>
                          )
                        })}
                        <div style={{ borderTop: '1px solid #f1f5f9', marginTop: '0.25rem' }}></div>
                        <button 
                          type="button" 
                          style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.5rem 0.75rem', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.85rem', color: user.isActive ? '#ef4444' : '#10b981', fontWeight: '500' }}
                          onMouseOver={(e) => e.target.style.background = '#f8fafc'}
                          onMouseOut={(e) => e.target.style.background = 'transparent'}
                          onClick={() => handleToggleStatus(user.id, user.isActive)}
                        >
                          {user.isActive ? 'Ban User' : 'Activate User'}
                        </button>
                      </div>
                    )}
                  </span>
                </div>
              ))}
              {users.length === 0 && <div style={{ padding: '3rem', textAlign: 'center', color: '#64748b', fontSize: '1rem' }}>No users found matching your criteria.</div>}
            </div>

            <div className="pagination" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '2rem' }}>
              <button 
                type="button" 
                className="secondary-button" 
                disabled={page === 0} 
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                style={{ padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: page === 0 ? '#f1f5f9' : 'white', cursor: page === 0 ? 'not-allowed' : 'pointer' }}
              >
                Previous
              </button>
              <span style={{ color: '#475569', fontSize: '0.9rem' }}>
                Page <strong style={{ color: '#0f172a' }}>{page + 1}</strong> of <strong style={{ color: '#0f172a' }}>{totalPages === 0 ? 1 : totalPages}</strong>
              </span>
              <button 
                type="button" 
                className="secondary-button" 
                disabled={page >= totalPages - 1} 
                onClick={() => setPage((p) => p + 1)}
                style={{ padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: page >= totalPages - 1 ? '#f1f5f9' : 'white', cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer' }}
              >
                Next
              </button>
            </div>
          </>
        )}
      </section>
    </PageTransition>
  )
}

export default AdminUsersPage
