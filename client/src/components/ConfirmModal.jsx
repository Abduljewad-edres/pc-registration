import { useState } from 'react';
import { X } from 'lucide-react';

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter reason...',
  loading = false,
  onCancel,
  onConfirm,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (requireReason && reason.trim().length < 5) {
      setError('Please provide a reason of at least 5 characters.');
      return;
    }
    setError('');
    onConfirm(reason.trim());
    setReason('');
  };

  const handleClose = () => {
    setReason('');
    setError('');
    onCancel();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 id="confirm-modal-title" style={{ fontSize: 18, fontWeight: 700 }}>
            {title}
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="btn btn-ghost btn-sm"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>
        {description && (
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
            {description}
          </p>
        )}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {requireReason && (
            <div className="form-group">
              <label className="form-label" htmlFor="modal-reason-input">
                {reasonLabel} <span className="req">*</span>
              </label>
              <textarea
                id="modal-reason-input"
                rows={3}
                className="form-textarea"
                placeholder={reasonPlaceholder}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
              {error && <span className="form-error">{error}</span>}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-secondary" onClick={handleClose} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className={`btn ${confirmVariant === 'danger' ? 'btn-danger' : 'btn-primary'}`}
              disabled={loading}
            >
              {loading ? 'Processing...' : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
