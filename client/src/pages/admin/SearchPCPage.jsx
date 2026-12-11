import { Printer, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

export function SearchPCPage() {
  const [regIdQuery, setRegIdQuery] = useState('');
  const [exactLoading, setExactLoading] = useState(false);
  const [exactResult, setExactResult] = useState(null);
  const [exactError, setExactError] = useState('');

  const [generalQuery, setGeneralQuery] = useState('');
  const [generalLoading, setGeneralLoading] = useState(false);
  const [generalResults, setGeneralResults] = useState(null);

  const handleExactSearch = async (e) => {
    e.preventDefault();
    if (!regIdQuery.trim()) return;
    setExactLoading(true);
    setExactResult(null);
    setExactError('');
    try {
      const res = await apiRequest(`/registrations/search/${encodeURIComponent(regIdQuery.trim())}`);
      setExactResult(res.registration);
    } catch (err) {
      setExactError(err.message);
    } finally {
      setExactLoading(false);
    }
  };

  const handleGeneralSearch = async (e) => {
    e.preventDefault();
    if (!generalQuery.trim()) return;
    setGeneralLoading(true);
    try {
      const res = await apiRequest(
        `/admin/registrations?search=${encodeURIComponent(generalQuery.trim())}&limit=25`
      );
      setGeneralResults(res.registrations || []);
    } catch {
      setGeneralResults([]);
    } finally {
      setGeneralLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Search &amp; Retrieve PC Information</h1>
          <p className="page-desc">
            Look up any registered personal computer by its unique Registration ID or owner/hardware fields.
          </p>
        </div>
      </div>

      {/* Dedicated Registration ID Search */}
      <div className="card" style={{ borderTop: '4px solid var(--hu-green)' }}>
        <h2 className="card-title">Search by Unique Registration ID</h2>
        <p className="card-subtitle" style={{ marginBottom: 14 }}>
          Enter the official HU-PCReg identifier (e.g. <span className="mono">HU-PC-2026-000001</span>) for instant lookup.
        </p>

        <form onSubmit={handleExactSearch} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-input mono"
            style={{ flex: 1, minWidth: 240, fontSize: 15 }}
            placeholder="HU-PC-2026-000001"
            value={regIdQuery}
            onChange={(e) => setRegIdQuery(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={exactLoading}>
            <Search size={16} />
            {exactLoading ? 'Searching...' : 'Search Registration ID'}
          </button>
        </form>

        {exactError && (
          <div className="alert alert-error" style={{ marginTop: 16 }}>
            <span>{exactError}</span>
          </div>
        )}

        {exactResult && (
          <div
            style={{
              marginTop: 18,
              padding: 20,
              borderRadius: 12,
              border: '1px solid var(--hu-green-border)',
              background: 'var(--surface-muted)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="mono" style={{ fontSize: 20, fontWeight: 800, color: 'var(--hu-green)' }}>
                  {exactResult.registrationId}
                </span>
                <StatusBadge status={exactResult.registrationStatus} />
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to={`/admin/registrations/${exactResult._id}`} className="btn btn-primary btn-sm">
                  Open Full Record
                </Link>
                {exactResult.registrationStatus === 'approved' && (
                  <Link to={`/admin/registrations/${exactResult._id}/certificate`} className="btn btn-secondary btn-sm">
                    <Printer size={14} /> Certificate
                  </Link>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <OwnerPhotoAvatar photo={exactResult.ownerPhoto} name={exactResult.fullName} size={104} rounded={12} />
              <div className="form-grid" style={{ flex: 1, minWidth: 260, fontSize: 14 }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                    Owner Information
                  </div>
                  <div><strong>Full Name:</strong> {exactResult.fullName}</div>
                  <div><strong>University ID:</strong> <span className="mono">{exactResult.universityId}</span></div>
                  <div><strong>Phone:</strong> {exactResult.phoneNumber}</div>
                  <div><strong>Department:</strong> {exactResult.department}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>
                    Computer Information
                  </div>
                  <div><strong>Type:</strong> {exactResult.computerType}</div>
                  <div><strong>Brand &amp; Model:</strong> {exactResult.brand} {exactResult.model}</div>
                  <div><strong>Serial Number:</strong> <span className="mono">{exactResult.serialNumber}</span></div>
                  <div><strong>Registered Date:</strong> {formatDate(exactResult.registeredAt, true)}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Multi-field Search */}
      <div className="card">
        <h2 className="card-title">Additional Field Search</h2>
        <p className="card-subtitle" style={{ marginBottom: 14 }}>
          Search across University ID, Owner Full Name, Serial Number, Department, or Computer Model.
        </p>

        <form onSubmit={handleGeneralSearch} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
          <input
            type="text"
            className="form-input"
            style={{ flex: 1, minWidth: 240 }}
            placeholder="Search by University ID, owner name, serial number, department, or model..."
            value={generalQuery}
            onChange={(e) => setGeneralQuery(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-secondary" disabled={generalLoading}>
            <Search size={16} />
            {generalLoading ? 'Searching...' : 'Search Records'}
          </button>
        </form>

        {generalResults !== null && (
          generalResults.length === 0 ? (
            <div className="alert alert-info">
              <span>No registration records matched &ldquo;{generalQuery}&rdquo;.</span>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Registration ID</th>
                    <th>Owner</th>
                    <th>University ID</th>
                    <th>Computer</th>
                    <th>Serial Number</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {generalResults.map((reg) => (
                    <tr key={reg._id}>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--hu-green)' }}>{reg.registrationId}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <OwnerPhotoAvatar photo={reg.ownerPhoto} name={reg.fullName} size={36} />
                          <div>
                            <div style={{ fontWeight: 600 }}>{reg.fullName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{reg.department}</div>
                          </div>
                        </div>
                      </td>
                      <td className="mono">{reg.universityId}</td>
                      <td>{reg.brand} {reg.model} ({reg.computerType})</td>
                      <td className="mono">{reg.serialNumber}</td>
                      <td><StatusBadge status={reg.registrationStatus} /></td>
                      <td>
                        <Link to={`/admin/registrations/${reg._id}`} className="btn btn-secondary btn-sm">
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
}
