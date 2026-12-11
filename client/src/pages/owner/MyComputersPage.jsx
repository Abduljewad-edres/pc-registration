import { Copy, PlusCircle, Printer, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

export function MyComputersPage() {
  const { showToast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      ...(status !== 'all' ? { status } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    }).toString();

    apiRequest(`/registrations/my${qs ? `?${qs}` : ''}`)
      .then((res) => {
        if (active) setRegistrations(res.registrations || []);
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
  }, [search, status, showToast]);

  const copyId = async (regId) => {
    await navigator.clipboard.writeText(regId);
    showToast(`Copied ${regId}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Registered Computer</h1>
          <p className="page-desc">View your submitted registration, status, owner photo, and printable confirmation.</p>
        </div>
        {!loading && registrations.length === 0 && (
          <Link to="/owner/register-pc" className="btn btn-primary">
            <PlusCircle size={16} /> Register Your PC
          </Link>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search by Registration ID, serial, brand, or model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-select"
            style={{ width: 210 }}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Verification</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading computers..." />
        ) : registrations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
            No matching computer registrations found.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Photo</th>
                  <th>Registration ID</th>
                  <th>Type</th>
                  <th>Brand &amp; Model</th>
                  <th>Serial Number</th>
                  <th>Registered Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((reg) => (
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
                          className="btn btn-ghost btn-sm"
                          style={{ padding: 4 }}
                          onClick={() => copyId(reg.registrationId)}
                          title="Copy Registration ID"
                        >
                          <Copy size={13} />
                        </button>
                      </div>
                    </td>
                    <td>{reg.computerType}</td>
                    <td>{reg.brand} {reg.model}</td>
                    <td className="mono">{reg.serialNumber}</td>
                    <td>{formatDate(reg.registeredAt)}</td>
                    <td><StatusBadge status={reg.registrationStatus} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Link to={`/owner/registrations/${reg._id}`} className="btn btn-secondary btn-sm">
                          Details
                        </Link>
                        {reg.registrationStatus === 'approved' && (
                          <Link to={`/owner/registrations/${reg._id}/certificate`} className="btn btn-primary btn-sm">
                            <Printer size={14} /> Print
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
