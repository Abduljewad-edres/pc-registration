import { CheckCircle2, Eye, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmModal } from '../../components/ConfirmModal.jsx';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { Pagination } from '../../components/Pagination.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { formatDate } from '../../utils/constants.js';

export function PendingRegistrationsPage() {
  const { showToast } = useToast();
  const [registrations, setRegistrations] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [actionType, setActionType] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPendingPage = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/admin/registrations/pending?page=${page}&limit=15`);
      setRegistrations(res.registrations || []);
      setPagination(res.pagination);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    apiRequest('/admin/registrations/pending?page=1&limit=15')
      .then((res) => {
        if (active) {
          setRegistrations(res.registrations || []);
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
  }, [showToast]);

  const handleConfirm = async (reason) => {
    if (!selected || !actionType) return;
    setSubmitting(true);
    try {
      if (actionType === 'approve') {
        const res = await apiRequest(`/admin/registrations/${selected._id}/approve`, { method: 'PATCH' });
        showToast(res.message);
      } else {
        const res = await apiRequest(`/admin/registrations/${selected._id}/reject`, {
          method: 'PATCH',
          body: { reason },
        });
        showToast(res.message);
      }
      setSelected(null);
      setActionType(null);
      loadPendingPage(pagination.page);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Pending Registrations Queue</h1>
          <p className="page-desc">
            Review self-submitted computer registrations and verify serial numbers before approval.
          </p>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <LoadingSpinner label="Loading pending registrations..." />
        ) : registrations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
            All caught up! There are no pending registrations awaiting review.
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Registration ID</th>
                    <th>Owner &amp; Univ ID</th>
                    <th>Department</th>
                    <th>Computer</th>
                    <th>Serial Number</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {registrations.map((reg) => (
                    <tr key={reg._id}>
                      <td className="mono" style={{ fontWeight: 700, color: 'var(--hu-green)' }}>
                        {reg.registrationId}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <OwnerPhotoAvatar photo={reg.ownerPhoto} name={reg.fullName} size={36} />
                          <div>
                            <div style={{ fontWeight: 600 }}>{reg.fullName}</div>
                            <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {reg.universityId}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{reg.department}</td>
                      <td>
                        <div>{reg.brand} {reg.model}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{reg.computerType}</div>
                      </td>
                      <td className="mono">{reg.serialNumber}</td>
                      <td>{formatDate(reg.registeredAt)}</td>
                      <td><StatusBadge status={reg.registrationStatus} /></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setSelected(reg);
                              setActionType('approve');
                            }}
                          >
                            <CheckCircle2 size={14} /> Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => {
                              setSelected(reg);
                              setActionType('reject');
                            }}
                          >
                            <XCircle size={14} /> Reject
                          </button>
                          <Link to={`/admin/registrations/${reg._id}`} className="btn btn-secondary btn-sm">
                            <Eye size={14} /> Details
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={loadPendingPage}
            />
          </>
        )}
      </div>

      <ConfirmModal
        open={actionType === 'approve'}
        title="Approve Registration"
        description={
          selected
            ? `Verify and approve ${selected.registrationId} (${selected.brand} ${selected.model}, S/N: ${selected.serialNumber}) for ${selected.fullName}?`
            : ''
        }
        confirmLabel="Approve"
        loading={submitting}
        onCancel={() => {
          setSelected(null);
          setActionType(null);
        }}
        onConfirm={() => handleConfirm()}
      />

      <ConfirmModal
        open={actionType === 'reject'}
        title="Reject Registration"
        description={
          selected
            ? `Reject ${selected.registrationId} for ${selected.fullName}. A clear rejection reason is required.`
            : ''
        }
        confirmLabel="Reject Registration"
        confirmVariant="danger"
        requireReason
        reasonLabel="Rejection Reason"
        reasonPlaceholder="Explain why this registration is rejected..."
        loading={submitting}
        onCancel={() => {
          setSelected(null);
          setActionType(null);
        }}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
