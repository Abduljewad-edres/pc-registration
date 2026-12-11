import { CheckCircle2, Clock, Copy, Laptop, PlusCircle, Printer, Search, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

export function OwnerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lookupId, setLookupId] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/registrations/my')
      .then((res) => {
        if (active) setRegistrations(res.registrations || []);
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const approvedCount = registrations.filter((r) => r.registrationStatus === 'approved').length;
  const pendingCount = registrations.filter((r) => r.registrationStatus === 'pending').length;
  const rejectedCount = registrations.filter((r) => r.registrationStatus === 'rejected').length;

  const handleCopy = async (regId) => {
    await navigator.clipboard.writeText(regId);
    showToast(`Copied ${regId}`);
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    if (!lookupId.trim()) return;
    try {
      const res = await apiRequest(`/registrations/search/${encodeURIComponent(lookupId.trim())}`);
      setLookupResult(res.registration);
    } catch (err) {
      setLookupError(err.message);
    }
  };

  const hasRegisteredPc = registrations.length >= 1;

  if (loading) return <LoadingSpinner label="Loading your dashboard..." />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.fullName}</h1>
          <p className="page-desc">
            University ID: <span className="mono" style={{ fontWeight: 700, color: 'var(--hu-green)' }}>{user?.universityId}</span> • {user?.department}
          </p>
        </div>
        {!hasRegisteredPc ? (
          <Link to="/owner/register-pc" className="btn btn-primary">
            <PlusCircle size={17} /> Register Your PC
          </Link>
        ) : (
          <span className="badge badge-approved" style={{ padding: '8px 14px', fontSize: 12.5 }}>
            <CheckCircle2 size={15} /> 1 PC Registered (Account Limit)
          </span>
        )}
      </div>

      {/* KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Registered PCs</div>
            <div className="kpi-value">{registrations.length}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
            <Laptop size={21} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Approved</div>
            <div className="kpi-value">{approvedCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#dcfce7', color: '#166534' }}>
            <CheckCircle2 size={21} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Pending Review</div>
            <div className="kpi-value">{pendingCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#fef3c7', color: '#92400e' }}>
            <Clock size={21} />
          </div>
        </div>
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Rejected</div>
            <div className="kpi-value">{rejectedCount}</div>
          </div>
          <div className="kpi-icon" style={{ background: '#fee2e2', color: '#991b1b' }}>
            <XCircle size={21} />
          </div>
        </div>
      </div>

      {/* Quick ID Retrieval */}
      <div className="card">
        <h2 className="card-title">Retrieve by Registration ID</h2>
        <p className="card-subtitle" style={{ marginBottom: 12 }}>
          Enter your unique HU-PC Registration ID to inspect its status or print confirmation.
        </p>
        <form onSubmit={handleLookup} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-input mono"
            style={{ flex: 1, minWidth: 220 }}
            placeholder="e.g. HU-PC-2026-000001"
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
          />
          <button type="submit" className="btn btn-secondary">
            <Search size={16} /> Retrieve Record
          </button>
        </form>
        {lookupError && (
          <div className="alert alert-error" style={{ marginTop: 12 }}>
            <span>{lookupError}</span>
          </div>
        )}
        {lookupResult && (
          <div
            style={{
              marginTop: 14,
              padding: 14,
              borderRadius: 10,
              background: 'var(--hu-green-soft)',
              border: '1px solid var(--hu-green-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <OwnerPhotoAvatar photo={lookupResult.ownerPhoto} name={lookupResult.fullName} size={52} />
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong className="mono">{lookupResult.registrationId}</strong>
                  <StatusBadge status={lookupResult.registrationStatus} />
                </div>
                <div style={{ fontSize: 13.5, marginTop: 4 }}>
                  {lookupResult.computerType} • {lookupResult.brand} {lookupResult.model} (S/N:{' '}
                  <span className="mono">{lookupResult.serialNumber}</span>)
                </div>
              </div>
            </div>
            <Link to={`/owner/registrations/${lookupResult._id}`} className="btn btn-primary btn-sm">
              Open Details
            </Link>
          </div>
        )}
      </div>

      {/* Recent PCs */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">My Registered Personal Computers</h2>
            <p className="card-subtitle">Track verification progress and access approved confirmation certificates.</p>
          </div>
          <Link to="/owner/my-computers" className="btn btn-secondary btn-sm">
            View All ({registrations.length})
          </Link>
        </div>

        {registrations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
            <p>You have not registered any personal computers yet.</p>
            <Link to="/owner/register-pc" className="btn btn-primary" style={{ marginTop: 14 }}>
              <PlusCircle size={16} /> Register Your First PC
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Owner Photo</th>
                  <th>Registration ID</th>
                  <th>Computer</th>
                  <th>Serial Number</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {registrations.slice(0, 6).map((reg) => (
                  <tr key={reg._id}>
                    <td>
                      <OwnerPhotoAvatar photo={reg.ownerPhoto} name={reg.fullName} size={40} />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="mono" style={{ fontWeight: 700, color: 'var(--hu-green)' }}>
                          {reg.registrationId}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(reg.registrationId)}
                          className="btn btn-ghost btn-sm"
                          style={{ padding: 4 }}
                          title="Copy Registration ID"
                        >
                          <Copy size={13} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{reg.brand} {reg.model}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{reg.computerType}</div>
                    </td>
                    <td className="mono">{reg.serialNumber}</td>
                    <td>{formatDate(reg.registeredAt)}</td>
                    <td><StatusBadge status={reg.registrationStatus} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Link to={`/owner/registrations/${reg._id}`} className="btn btn-secondary btn-sm">
                          Details
                        </Link>
                        {reg.registrationStatus === 'approved' && (
                          <Link
                            to={`/owner/registrations/${reg._id}/certificate`}
                            className="btn btn-primary btn-sm"
                            title="Print Registration Confirmation"
                          >
                            <Printer size={14} /> Certificate
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
