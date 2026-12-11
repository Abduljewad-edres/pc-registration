import { ArrowLeft, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { UniversityCrest } from '../../components/UniversityCrest.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

export function CertificatePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [registration, setRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest(`/registrations/${encodeURIComponent(id)}`)
      .then((res) => {
        if (active) setRegistration(res.registration);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <LoadingSpinner label="Preparing registration confirmation..." />;

  const backPath = user?.role === 'admin' ? `/admin/registrations/${id}` : `/owner/registrations/${id}`;

  if (error || !registration) {
    return (
      <div className="card">
        <div className="alert alert-error">{error || 'Registration not found.'}</div>
        <div style={{ marginTop: 14 }}>
          <Link to={backPath} className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} /> Back
          </Link>
        </div>
      </div>
    );
  }

  const isApproved = registration.registrationStatus === 'approved';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <Link to={backPath} className="btn btn-secondary">
          <ArrowLeft size={16} />
          Back to Record Details
        </Link>
        {isApproved && (
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <Printer size={16} />
            Print / Save as PDF
          </button>
        )}
      </div>

      {!isApproved ? (
        <div className="card">
          <div className="alert alert-warning">
            <span>
              Official registration confirmation certificates are only issued for <strong>Approved</strong> registrations.
              Current status: <strong>{registration.registrationStatus}</strong>.
            </span>
          </div>
        </div>
      ) : (
        <div className="certificate-sheet">
          <div className="certificate-inner-border">
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '2px solid #1e3a8a',
                paddingBottom: 18,
                marginBottom: 22,
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <UniversityCrest size={56} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#b45309', textTransform: 'uppercase' }}>
                    Haramaya University
                  </div>
                  <h1 style={{ fontSize: 22, fontWeight: 800, color: '#1e3a8a', marginTop: 2 }}>
                    HU-PCReg Official Registration Confirmation
                  </h1>
                  <div style={{ fontSize: 12.5, color: '#475569' }}>
                    Haramaya University Personal Computer Registration System
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <StatusBadge status={registration.registrationStatus} />
              </div>
            </div>

            {/* Prominent ID Banner */}
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: 10,
                padding: '14px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 24,
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#1e40af' }}>
                  Unique Registration ID
                </div>
                <div className="mono" style={{ fontSize: 24, fontWeight: 700, color: '#1e3a8a', marginTop: 2 }}>
                  {registration.registrationId}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#475569' }}>
                  Approval Date
                </div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  {formatDate(registration.approvedAt || registration.registeredAt, true)}
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 20 }}>
              <div style={{ padding: 16, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <h2 style={{ fontSize: 14, fontWeight: 700, textTransform: 'uppercase', color: '#1e3a8a', marginBottom: 12 }}>
                  Owner Information
                </h2>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                  <OwnerPhotoAvatar photo={registration.ownerPhoto} name={registration.fullName} size={86} rounded={8} />
                  <dl style={{ margin: 0, display: 'grid', gap: 10, fontSize: 13.5, flex: 1 }}>
                    <div>
                      <dt style={{ color: '#64748b', fontSize: 12 }}>Full Name</dt>
                      <dd style={{ margin: 0, fontWeight: 600 }}>{registration.fullName}</dd>
                    </div>
                    <div>
                      <dt style={{ color: '#64748b', fontSize: 12 }}>University ID Number</dt>
                      <dd className="mono" style={{ margin: 0, fontWeight: 600 }}>{registration.universityId}</dd>
                    </div>
                    <div>
                      <dt style={{ color: '#64748b', fontSize: 12 }}>Department</dt>
                      <dd style={{ margin: 0, fontWeight: 600 }}>{registration.department}</dd>
                    </div>
                    <div>
                      <dt style={{ color: '#64748b', fontSize: 12 }}>Phone Number</dt>
                      <dd style={{ margin: 0, fontWeight: 600 }}>{registration.phoneNumber}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              <div style={{ padding: 16, border: '1px solid #e2e8f0', borderRadius: 8 }}>
                <h2 style={{ fontSize: 14, fontWeight: 700, textTransform: 'uppercase', color: '#1e3a8a', marginBottom: 12 }}>
                  Computer Information
                </h2>
                <dl style={{ margin: 0, display: 'grid', gap: 10, fontSize: 13.5 }}>
                  <div>
                    <dt style={{ color: '#64748b', fontSize: 12 }}>Computer Type</dt>
                    <dd style={{ margin: 0, fontWeight: 600 }}>{registration.computerType}</dd>
                  </div>
                  <div>
                    <dt style={{ color: '#64748b', fontSize: 12 }}>Brand &amp; Model</dt>
                    <dd style={{ margin: 0, fontWeight: 600 }}>{registration.brand} {registration.model}</dd>
                  </div>
                  <div>
                    <dt style={{ color: '#64748b', fontSize: 12 }}>Manufacturer Serial Number</dt>
                    <dd className="mono" style={{ margin: 0, fontWeight: 700 }}>{registration.serialNumber}</dd>
                  </div>
                  <div>
                    <dt style={{ color: '#64748b', fontSize: 12 }}>Registration Date</dt>
                    <dd style={{ margin: 0, fontWeight: 600 }}>{formatDate(registration.registeredAt, true)}</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Footer / Signature */}
            <div
              style={{
                marginTop: 28,
                paddingTop: 18,
                borderTop: '1px dashed #cbd5e1',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                flexWrap: 'wrap',
                gap: 16,
                fontSize: 12.5,
                color: '#475569',
              }}
            >
              <div>
                <div>
                  <strong>Verified By:</strong> {registration.approvedBy?.fullName || 'HU-PCReg Administrator'}
                </div>
                <div style={{ marginTop: 4 }}>
                  Present this confirmation ID (<span className="mono">{registration.registrationId}</span>) when requested by campus security or administration.
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: '#1e3a8a' }}>HU-PCReg Digital Registry</div>
                <div>&ldquo;Register Once. Identify Instantly. Manage Securely.&rdquo;</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
