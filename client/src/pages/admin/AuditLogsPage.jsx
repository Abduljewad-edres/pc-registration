import { Search, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { Pagination } from '../../components/Pagination.jsx';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

const ACTION_OPTIONS = [
  'CREATE_REGISTRATION',
  'ADMIN_CREATE_REGISTRATION',
  'APPROVE_REGISTRATION',
  'REJECT_REGISTRATION',
  'UPDATE_REGISTRATION',
  'CHANGE_REGISTRATION_STATUS',
  'DEACTIVATE_REGISTRATION',
  'UPDATE_USER_STATUS',
  'RESOLVE_CORRECTION_REQUEST',
];

export function AuditLogsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('all');

  const buildQuery = useCallback(
    (page = 1) => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (search.trim()) params.set('search', search.trim());
      if (action !== 'all') params.set('action', action);
      return params.toString();
    },
    [search, action]
  );

  const fetchLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await apiRequest(`/admin/audit-logs?${buildQuery(page)}`);
        setLogs(res.logs || []);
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
    apiRequest(`/admin/audit-logs?${buildQuery(1)}`)
      .then((res) => {
        if (active) {
          setLogs(res.logs || []);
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={24} color="#1d4ed8" />
            System Audit Logs
          </h1>
          <p className="page-desc">
            Tamper-evident chronological log of administrative and registration lifecycle events.
          </p>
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
              placeholder="Search actor, Registration ID, or log details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: 250 }}
            value={action}
            onChange={(e) => setAction(e.target.value)}
          >
            <option value="all">All Actions</option>
            {ACTION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading audit logs..." />
        ) : logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
            No audit log entries matched your query.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Target Record</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDate(log.createdAt, true)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{log.actorName}</div>
                        {log.actorUniversityId && (
                          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                            {log.actorUniversityId}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-deactivated mono" style={{ fontSize: 11 }}>
                          {log.action}
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 600, color: 'var(--hu-green)' }}>
                        {log.targetIdentifier || log.targetRecordId}
                      </td>
                      <td style={{ minWidth: 260 }}>{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={fetchLogs}
            />
          </>
        )}
      </div>
    </div>
  );
}
