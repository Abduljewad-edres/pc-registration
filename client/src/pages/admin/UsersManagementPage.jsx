import { Search, ShieldBan, UserCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { Pagination } from '../../components/Pagination.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

export function UsersManagementPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [targetUser, setTargetUser] = useState(null);
  const [updating, setUpdating] = useState(false);

  const buildQuery = useCallback(
    (page = 1) => {
      const params = new URLSearchParams({ page: String(page), limit: '15' });
      if (search.trim()) params.set('search', search.trim());
      if (roleFilter !== 'all') params.set('role', roleFilter);
      if (statusFilter !== 'all') params.set('accountStatus', statusFilter);
      return params.toString();
    },
    [search, roleFilter, statusFilter]
  );

  const fetchUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await apiRequest(`/admin/users?${buildQuery(page)}`);
        setUsers(res.users || []);
        setPagination(res.pagination);
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    },
    [buildQuery, showToast]
  );

  useEffect(() => {
    let active = true;
    apiRequest(`/admin/users?${buildQuery(1)}`)
      .then((res) => {
        if (active) {
          setUsers(res.users || []);
          setPagination(res.pagination);
        }
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [buildQuery, showToast]);

  const handleToggleStatus = async () => {
    if (!targetUser) return;
    setUpdating(true);
    const nextStatus = targetUser.accountStatus === 'active' ? 'suspended' : 'active';
    try {
      const res = await apiRequest(`/admin/users/${targetUser._id}/status`, {
        method: 'PATCH',
        body: { accountStatus: nextStatus },
      });
      showToast(res.message);
      setTargetUser(null);
      fetchUsers(pagination.page);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Account Management</h1>
          <p className="page-desc">View registered PC owners and administrators, and manage account activation.</p>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search by name, University ID, email, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: 170 }}
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="owner">PC Owners</option>
            <option value="admin">Administrators</option>
          </select>
          <select
            className="form-select"
            style={{ width: 180 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Account Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading user accounts..." />
        ) : users.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
            No user accounts matched your filters.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Full Name</th>
                    <th>University ID</th>
                    <th>Department</th>
                    <th>Contact</th>
                    <th>Role</th>
                    <th>PCs</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const isSelf = u._id === currentUser?.id || u._id === currentUser?._id;
                    return (
                      <tr key={u._id}>
                        <td style={{ fontWeight: 600 }}>{u.fullName}</td>
                        <td className="mono">{u.universityId}</td>
                        <td>{u.department}</td>
                        <td>
                          <div>{u.email}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.phoneNumber}</div>
                        </td>
                        <td style={{ textTransform: 'capitalize', fontWeight: 600 }}>{u.role}</td>
                        <td>{u.pcCount ?? 0}</td>
                        <td><StatusBadge status={u.accountStatus} /></td>
                        <td>{formatDate(u.createdAt)}</td>
                        <td>
                          {isSelf ? (
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Current User</span>
                          ) : (
                            <button
                              type="button"
                              className={`btn btn-sm ${u.accountStatus === 'active' ? 'btn-danger' : 'btn-primary'}`}
                              onClick={() => setTargetUser(u)}
                            >
                              {u.accountStatus === 'active' ? (
                                <>
                                  <ShieldBan size={14} /> Suspend
                                </>
                              ) : (
                                <>
                                  <UserCheck size={14} /> Activate
                                </>
                              )}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={fetchUsers}
            />
          </>
        )}
      </div>

      <ConfirmModal
        open={Boolean(targetUser)}
        title={targetUser?.accountStatus === 'active' ? 'Suspend User Account' : 'Activate User Account'}
        description={
          targetUser
            ? `${targetUser.accountStatus === 'active' ? 'Suspend' : 'Reactivate'} account for ${targetUser.fullName} (${targetUser.universityId})?`
            : ''
        }
        confirmLabel={targetUser?.accountStatus === 'active' ? 'Suspend Account' : 'Activate Account'}
        confirmVariant={targetUser?.accountStatus === 'active' ? 'danger' : 'primary'}
        loading={updating}
        onCancel={() => setTargetUser(null)}
        onConfirm={handleToggleStatus}
      />
    </div>
  );
}
