import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  FileText,
  Printer,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { OwnerPhotoField } from '../../components/OwnerPhotoField.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { COMPUTER_BRANDS, HARAMAYA_DEPARTMENTS, formatDate } from '../../utils/constants.js';

export function RegistrationDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [registration, setRegistration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal states
  const [modalAction, setModalAction] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Edit record state
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  // Correction request state
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctionMessage, setCorrectionMessage] = useState('');

  const applyRegistrationData = (reg) => {
    setRegistration(reg);
    setEditForm({
      fullName: reg.fullName,
      universityId: reg.universityId,
      phoneNumber: reg.phoneNumber,
      department: reg.department,
      ownerPhoto: reg.ownerPhoto || null,
      computerType: reg.computerType,
      brand: reg.brand,
      model: reg.model,
      serialNumber: reg.serialNumber,
    });
  };

  useEffect(() => {
    let active = true;
    apiRequest(`/registrations/${encodeURIComponent(id)}`)
      .then((res) => {
        if (active) {
          setError('');
          applyRegistrationData(res.registration);
        }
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

  const copyId = async () => {
    if (!registration) return;
    await navigator.clipboard.writeText(registration.registrationId);
    showToast(`Copied ${registration.registrationId}`);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const payload = isAdmin
        ? editForm
        : registration.registrationStatus === 'approved'
          ? { phoneNumber: editForm.phoneNumber }
          : {
              phoneNumber: editForm.phoneNumber,
              department: editForm.department,
              ownerPhoto: editForm.ownerPhoto,
              computerType: editForm.computerType,
              brand: editForm.brand,
              model: editForm.model,
              serialNumber: editForm.serialNumber,
            };

      const res = await apiRequest(`/registrations/${registration._id}`, {
        method: 'PUT',
        body: payload,
      });
      setRegistration(res.registration);
      setEditing(false);
      showToast(res.message || 'Record updated successfully.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleModalConfirm = async (reason) => {
    if (!registration || !modalAction) return;
    setActionLoading(true);
    try {
      let res;
      if (modalAction === 'approve') {
        res = await apiRequest(`/admin/registrations/${registration._id}/approve`, {
          method: 'PATCH',
        });
      } else if (modalAction === 'reject') {
        res = await apiRequest(`/admin/registrations/${registration._id}/reject`, {
          method: 'PATCH',
          body: { reason },
        });
      } else {
        res = await apiRequest(`/admin/registrations/${registration._id}/status`, {
          method: 'PATCH',
          body: { status: modalAction, reason },
        });
      }
      setRegistration(res.registration);
      setModalAction(null);
      showToast(res.message);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCorrectionSubmit = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      const res = await apiRequest(`/registrations/${registration._id}/corrections`, {
        method: 'POST',
        body: { message: correctionMessage },
      });
      setRegistration(res.registration);
      setCorrectionMessage('');
      setCorrectionOpen(false);
      showToast('Correction request submitted to administrators.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleResolveCorrection = async (correctionId, status) => {
    try {
      const res = await apiRequest(
        `/admin/registrations/${registration._id}/corrections/${correctionId}`,
        {
          method: 'PATCH',
          body: { status },
        }
      );
      setRegistration(res.registration);
      showToast(`Correction request marked ${status}.`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingSpinner label="Loading registration record..." />;

  const backUrl = isAdmin ? '/admin/registrations' : '/owner/my-computers';

  if (error || !registration) {
    return (
      <div className="card">
        <div className="alert alert-error">{error || 'Record not found.'}</div>
        <div style={{ marginTop: 14 }}>
          <Link to={backUrl} className="btn btn-secondary">
            <ArrowLeft size={16} /> Back
          </Link>
        </div>
      </div>
    );
  }

  const certUrl = isAdmin
    ? `/admin/registrations/${registration._id}/certificate`
    : `/owner/registrations/${registration._id}/certificate`;

  const canOwnerEdit = !isAdmin && ['pending', 'approved'].includes(registration.registrationStatus);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <Link to={backUrl} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, marginBottom: 8 }}>
            <ArrowLeft size={15} /> Back to list
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 className="page-title mono">{registration.registrationId}</h1>
            <button type="button" onClick={copyId} className="btn btn-secondary btn-sm" title="Copy Registration ID">
              <Copy size={14} /> Copy ID
            </button>
            <StatusBadge status={registration.registrationStatus} />
          </div>
          <p className="page-desc">
            Registered on {formatDate(registration.registeredAt, true)}
            {registration.approvedAt ? ` • Approved on ${formatDate(registration.approvedAt, true)}` : ''}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {registration.registrationStatus === 'approved' && (
            <Link to={certUrl} className="btn btn-primary">
              <Printer size={16} /> View / Print Certificate
            </Link>
          )}
          {(isAdmin || canOwnerEdit) && (
            <button type="button" className="btn btn-secondary" onClick={() => setEditing((v) => !v)}>
              <Edit3 size={16} /> {editing ? 'Cancel Edit' : isAdmin ? 'Edit Record' : registration.registrationStatus === 'approved' ? 'Update Phone' : 'Edit Submission'}
            </button>
          )}
          {!isAdmin && (
            <button type="button" className="btn btn-secondary" onClick={() => setCorrectionOpen((v) => !v)}>
              <FileText size={16} /> Request Correction
            </button>
          )}
        </div>
      </div>

      {/* Status Alerts */}
      {registration.registrationStatus === 'rejected' && registration.rejectionReason && (
        <div className="alert alert-error">
          <XCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Rejection Reason:</strong> {registration.rejectionReason}
          </div>
        </div>
      )}
      {['suspended', 'deactivated'].includes(registration.registrationStatus) && registration.statusReason && (
        <div className="alert alert-warning">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Status Note:</strong> {registration.statusReason}
          </div>
        </div>
      )}

      {/* Admin Action Bar */}
      {isAdmin && (
        <div className="card" style={{ background: 'var(--surface-muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong style={{ fontSize: 14 }}>Administrator Controls</strong>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                Verify registration details or manage lifecycle status. Registration ID remains permanent.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {['pending', 'rejected'].includes(registration.registrationStatus) && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalAction('approve')}>
                  <CheckCircle2 size={15} /> Approve
                </button>
              )}
              {registration.registrationStatus === 'pending' && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setModalAction('reject')}>
                  <XCircle size={15} /> Reject
                </button>
              )}
              {registration.registrationStatus === 'approved' && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalAction('suspended')}>
                  <ShieldAlert size={15} /> Suspend
                </button>
              )}
              {['suspended', 'deactivated'].includes(registration.registrationStatus) && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setModalAction('approved')}>
                  <CheckCircle2 size={15} /> Reactivate (Approve)
                </button>
              )}
              {registration.registrationStatus !== 'deactivated' && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setModalAction('deactivated')}>
                  Deactivate Record
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Form */}
      {editing && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 14 }}>
            {isAdmin ? 'Update Official Registration Record' : 'Update Permitted Information'}
          </h2>
          <form onSubmit={handleSaveEdit} className="form-grid">
            {isAdmin && (
              <>
                <div className="form-group">
                  <label className="form-label">Owner Full Name</label>
                  <input
                    className="form-input"
                    value={editForm.fullName}
                    onChange={(e) => setEditForm((p) => ({ ...p, fullName: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">University ID</label>
                  <input
                    className="form-input mono"
                    value={editForm.universityId}
                    onChange={(e) => setEditForm((p) => ({ ...p, universityId: e.target.value }))}
                    required
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                className="form-input"
                value={editForm.phoneNumber}
                onChange={(e) => setEditForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                required
              />
            </div>

            {(isAdmin || registration.registrationStatus === 'pending') && (
              <>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select
                    className="form-select"
                    value={editForm.department}
                    onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
                  >
                    {HARAMAYA_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Computer Type</label>
                  <select
                    className="form-select"
                    value={editForm.computerType}
                    onChange={(e) => setEditForm((p) => ({ ...p, computerType: e.target.value }))}
                  >
                    <option value="Laptop">Laptop</option>
                    <option value="Desktop">Desktop</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <select
                    className="form-select"
                    value={editForm.brand}
                    onChange={(e) => setEditForm((p) => ({ ...p, brand: e.target.value }))}
                  >
                    {COMPUTER_BRANDS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Model</label>
                  <input
                    className="form-input"
                    value={editForm.model}
                    onChange={(e) => setEditForm((p) => ({ ...p, model: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Serial Number</label>
                  <input
                    className="form-input mono"
                    value={editForm.serialNumber}
                    onChange={(e) => setEditForm((p) => ({ ...p, serialNumber: e.target.value }))}
                    required
                  />
                </div>
                <OwnerPhotoField
                  label="Update PC Owner Photo"
                  value={editForm.ownerPhoto}
                  onChange={(val) => setEditForm((p) => ({ ...p, ownerPhoto: val }))}
                />
              </>
            )}

            <div className="form-group full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                {actionLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Correction Request Form */}
      {correctionOpen && !isAdmin && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 8 }}>Submit Correction Request</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginBottom: 14 }}>
            Need to fix a typo in your computer model, serial number, or owner name? Describe the required change for an administrator.
          </p>
          <form onSubmit={handleCorrectionSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <textarea
              className="form-textarea"
              rows={3}
              placeholder="Explain what information needs to be corrected and why..."
              value={correctionMessage}
              onChange={(e) => setCorrectionMessage(e.target.value)}
              minLength={5}
              required
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setCorrectionOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={actionLoading}>
                <Send size={15} /> Submit Request
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Details Grid */}
      <div className="form-grid">
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 14 }}>Owner Information</h2>
          <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <OwnerPhotoAvatar photo={registration.ownerPhoto} name={registration.fullName} size={104} rounded={12} />
            <dl style={{ margin: 0, display: 'grid', gap: 12, flex: 1, minWidth: 180 }}>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Full Name</dt>
                <dd style={{ margin: 0, fontWeight: 600 }}>{registration.fullName}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>University ID</dt>
                <dd className="mono" style={{ margin: 0, fontWeight: 600 }}>{registration.universityId}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Department</dt>
                <dd style={{ margin: 0, fontWeight: 600 }}>{registration.department}</dd>
              </div>
              <div>
                <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Phone Number</dt>
                <dd style={{ margin: 0, fontWeight: 600 }}>{registration.phoneNumber}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 14 }}>Computer Information</h2>
          <dl style={{ margin: 0, display: 'grid', gap: 12 }}>
            <div>
              <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Registration ID</dt>
              <dd className="mono" style={{ margin: 0, fontWeight: 700, color: 'var(--hu-green)' }}>
                {registration.registrationId}
              </dd>
            </div>
            <div>
              <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Computer Type</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>{registration.computerType}</dd>
            </div>
            <div>
              <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Brand &amp; Model</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>{registration.brand} — {registration.model}</dd>
            </div>
            <div>
              <dt style={{ fontSize: 12, color: 'var(--text-muted)' }}>Serial Number</dt>
              <dd className="mono" style={{ margin: 0, fontWeight: 700 }}>{registration.serialNumber}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Correction Requests */}
      {registration.correctionRequests?.length > 0 && (
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>Correction Requests</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {registration.correctionRequests.map((reqItem) => (
              <div
                key={reqItem._id}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-muted)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span className={`badge badge-${reqItem.status}`}>{reqItem.status}</span>
                    <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                      Submitted by {reqItem.requestedByName} on {formatDate(reqItem.createdAt, true)}
                    </span>
                  </div>
                  <p style={{ fontSize: 14 }}>{reqItem.message}</p>
                </div>
                {isAdmin && reqItem.status === 'open' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleResolveCorrection(reqItem._id, 'resolved')}
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleResolveCorrection(reqItem._id, 'dismissed')}
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div className="card">
        <h2 className="card-title" style={{ marginBottom: 14 }}>Record History</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[...(registration.history || [])].reverse().map((entry, idx) => (
            <div
              key={entry._id || idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
                paddingBottom: 10,
                borderBottom: idx === registration.history.length - 1 ? 'none' : '1px solid var(--border)',
              }}
            >
              <Clock size={16} color="#1d4ed8" style={{ marginTop: 3, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{entry.summary}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  By {entry.changedByName || 'System'} • {formatDate(entry.changedAt, true)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        open={modalAction === 'approve'}
        title="Approve PC Registration"
        description={`Approve ${registration.registrationId} (${registration.brand} ${registration.model}) for ${registration.fullName}?`}
        confirmLabel="Approve Registration"
        loading={actionLoading}
        onCancel={() => setModalAction(null)}
        onConfirm={() => handleModalConfirm()}
      />
      <ConfirmModal
        open={modalAction === 'reject'}
        title="Reject PC Registration"
        description={`Reject ${registration.registrationId}. Please enter the official reason for rejection (visible to the owner).`}
        confirmLabel="Reject Registration"
        confirmVariant="danger"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="e.g. Serial number does not match physical device..."
        loading={actionLoading}
        onCancel={() => setModalAction(null)}
        onConfirm={handleModalConfirm}
      />
      <ConfirmModal
        open={['suspended', 'deactivated', 'approved'].includes(modalAction)}
        title={`Change Status to ${modalAction ? modalAction.toUpperCase() : ''}`}
        description={`Update ${registration.registrationId} status to "${modalAction}"? The Registration ID will remain permanently assigned to this record.`}
        confirmLabel="Confirm Status Change"
        confirmVariant={modalAction === 'approved' ? 'primary' : 'danger'}
        requireReason={modalAction === 'suspended' || modalAction === 'deactivated'}
        reasonLabel="Reason"
        reasonPlaceholder="Enter administrative reason..."
        loading={actionLoading}
        onCancel={() => setModalAction(null)}
        onConfirm={handleModalConfirm}
      />
    </div>
  );
}
