import {
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  FileBarChart2,
  Laptop,
  PlusCircle,
  Search,
  ShieldAlert,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest('/admin/dashboard')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  if (loading) return <LoadingSpinner label="Loading administrator dashboard..." />;
  if (!data) return null;

  const { stats, departmentStats, recentRegistrations } = data;
  const maxDeptTotal = Math.max(1, ...(departmentStats || []).map((d) => d.total));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Dashboard</h1>
          <p className="page-desc">
            Overview of Haramaya University personal computer registrations, verifications, and activity.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/search" className="btn btn-secondary">
            <Search size={16} /> Search PC
          </Link>
          <Link to="/admin/register-pc" className="btn btn-primary">
            <PlusCircle size={16} /> Register New PC
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Computers</div>
            <div className="kpi-value">{stats.totalComputers}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
            <Laptop size={21} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Approved</div>
            <div className="kpi-value">{stats.approvedCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#dcfce7', color: '#166534' }}>
            <CheckCircle2 size={21} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Pending Verification</div>
            <div className="kpi-value">{stats.pendingCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#fef3c7', color: '#92400e' }}>
            <Clock size={21} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Rejected</div>
            <div className="kpi-value">{stats.rejectedCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#fee2e2', color: '#991b1b' }}>
            <XCircle size={21} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Suspended / Deactivated</div>
            <div className="kpi-value">{stats.suspendedOrDeactivatedCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#ffedd5', color: '#9a3412' }}>
            <ShieldAlert size={21} />
          </div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Registered Owners</div>
            <div className="kpi-value">{stats.totalOwners}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#f0f9ff', color: '#0369a1' }}>
            <Users size={21} />
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: 12 }}>Quick Actions</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/register-pc" className="btn btn-primary btn-sm">
            <PlusCircle size={15} /> Register a New PC
          </Link>
          <Link to="/admin/search" className="btn btn-secondary btn-sm">
            <Search size={15} /> Search by Registration ID
          </Link>
          <Link to="/admin/pending" className="btn btn-secondary btn-sm">
            <CheckSquare size={15} /> Review Pending ({stats.pendingCount})
          </Link>
          <Link to="/admin/registrations" className="btn btn-secondary btn-sm">
            <ClipboardList size={15} /> View All Registrations
          </Link>
          <Link to="/admin/reports" className="btn btn-secondary btn-sm">
            <FileBarChart2 size={15} /> Generate Reports
          </Link>
        </div>
      </div>

      {/* Department Stats & Recent Registrations */}
      <div className="form-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Registrations by Department</h2>
              <p className="card-subtitle">Top departments with registered personal computers</p>
            </div>
          </div>
          {departmentStats.length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>No department statistics yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {departmentStats.slice(0, 8).map((dept) => (
                <div key={dept.department}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{dept.department}</span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      <strong>{dept.total}</strong> ({dept.approved} approved, {dept.pending} pending)
                    </span>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: '#e2e8f0', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.round((dept.total / maxDeptTotal) * 100)}%`,
                        height: '100%',
                        background: 'var(--hu-green)',
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Registrations</h2>
              <p className="card-subtitle">Latest submissions across campus</p>
            </div>
            <Link to="/admin/registrations" className="btn btn-ghost btn-sm">
              View All
            </Link>
          </div>
          {recentRegistrations.length === 0 ? (
            <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>No registrations submitted yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {recentRegistrations.map((reg) => (
                <Link
                  key={reg._id}
                  to={`/admin/registrations/${reg._id}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border)',
                    color: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <OwnerPhotoAvatar photo={reg.ownerPhoto} name={reg.fullName} size={38} />
                    <div style={{ minWidth: 0 }}>
                      <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--hu-green)' }}>
                        {reg.registrationId}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {reg.fullName} • {reg.brand} {reg.model}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                        {formatDate(reg.registeredAt)}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={reg.registrationStatus} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
