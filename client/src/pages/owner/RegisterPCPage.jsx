import { CheckCircle2, Copy, Laptop } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/LoadingSpinner.jsx';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { OwnerPhotoField } from '../../components/OwnerPhotoField.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { COMPUTER_BRANDS, HARAMAYA_DEPARTMENTS } from '../../utils/constants.js';

export function RegisterPCPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [checkingExisting, setCheckingExisting] = useState(true);
  const [existingRecord, setExistingRecord] = useState(null);

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phoneNumber: user?.phoneNumber || '',
    department: user?.department || HARAMAYA_DEPARTMENTS[0],
    ownerPhoto: null,
    computerType: 'Laptop',
    brand: 'Dell',
    customBrand: '',
    model: '',
    serialNumber: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdRecord, setCreatedRecord] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest('/registrations/my')
      .then((res) => {
        if (active && res.registrations?.length > 0) {
          setExistingRecord(res.registrations[0]);
        }
      })
      .catch(() => {
        // Ignore check failure; backend still enforces 1-PC limit
      })
      .finally(() => {
        if (active) setCheckingExisting(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.ownerPhoto) {
      setError('Please upload a photo of the PC owner.');
      return;
    }

    const finalBrand = form.brand === 'Other' ? form.customBrand.trim() : form.brand;
    if (!finalBrand) {
      setError('Please specify the computer brand.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/registrations', {
        method: 'POST',
        body: {
          fullName: form.fullName,
          phoneNumber: form.phoneNumber,
          department: form.department,
          ownerPhoto: form.ownerPhoto,
          computerType: form.computerType,
          brand: finalBrand,
          model: form.model,
          serialNumber: form.serialNumber,
        },
      });
      setCreatedRecord(res.registration);
      await refreshUser();
      showToast(`PC registered! ID: ${res.registration.registrationId}`);
    } catch (err) {
      setError(err.message || 'Could not submit registration.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingExisting) {
    return <LoadingSpinner label="Checking account registration status..." />;
  }

  if (existingRecord && !createdRecord) {
    return (
      <div className="card" style={{ maxWidth: 680, margin: '0 auto' }}>
        <div className="alert alert-info" style={{ marginBottom: 18 }}>
          <span>
            <strong>One Account, One PC Registration:</strong> Your account already has a registered personal computer.
            Additional computers cannot be registered under the same account.
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: 16,
            borderRadius: 12,
            border: '1px solid var(--border)',
            background: 'var(--surface-muted)',
            marginBottom: 18,
            flexWrap: 'wrap',
          }}
        >
          <OwnerPhotoAvatar photo={existingRecord.ownerPhoto} name={existingRecord.fullName} size={72} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: 18, fontWeight: 800, color: 'var(--hu-green)' }}>
                {existingRecord.registrationId}
              </span>
              <StatusBadge status={existingRecord.registrationStatus} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4 }}>
              {existingRecord.computerType} — {existingRecord.brand} {existingRecord.model}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Serial Number: <span className="mono">{existingRecord.serialNumber}</span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to={`/owner/registrations/${existingRecord._id}`} className="btn btn-primary">
            View My PC Record
          </Link>
          <Link to="/owner/dashboard" className="btn btn-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (createdRecord) {
    return (
      <div className="card" style={{ maxWidth: 680, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              background: '#eff6ff',
              color: '#1d4ed8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle2 size={26} />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>Registration Submitted Successfully</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              Your computer has been assigned a permanent Registration ID.
            </p>
          </div>
        </div>

        <div
          style={{
            padding: 18,
            borderRadius: 12,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
            marginBottom: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <OwnerPhotoAvatar photo={createdRecord.ownerPhoto} name={createdRecord.fullName} size={64} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>
                Generated Registration ID
              </div>
              <div className="mono" style={{ fontSize: 24, fontWeight: 800, color: '#1e3a8a', marginTop: 2 }}>
                {createdRecord.registrationId}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StatusBadge status={createdRecord.registrationStatus} />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(createdRecord.registrationId);
                showToast('Registration ID copied!');
              }}
            >
              <Copy size={14} /> Copy ID
            </button>
          </div>
        </div>

        <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 20 }}>
          <strong>Device:</strong> {createdRecord.computerType} — {createdRecord.brand} {createdRecord.model} (S/N:{' '}
          <span className="mono">{createdRecord.serialNumber}</span>)
          <br />
          <strong>Next Step:</strong> An authorized administrator will verify your submission. Once approved, you can
          print your official registration confirmation certificate.
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to={`/owner/registrations/${createdRecord._id}`} className="btn btn-primary">
            View Registration Details
          </Link>
          <Link to="/owner/dashboard" className="btn btn-secondary">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 820 }}>
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">Register Personal Computer</h1>
          <p className="page-desc">
            Submit your personal computer details and owner photo. Note: Each account can register one personal computer.
          </p>
        </div>
      </div>

      <div className="card">
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group full">
            <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--hu-green)', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
              Owner Information &amp; Photo
            </h2>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pc-owner-name">Full Name</label>
            <input
              id="pc-owner-name"
              className="form-input"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">University ID Number</label>
            <input className="form-input mono" value={user?.universityId || ''} disabled />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pc-phone">Phone Number <span className="req">*</span></label>
            <input
              id="pc-phone"
              className="form-input"
              value={form.phoneNumber}
              onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pc-dept">Department <span className="req">*</span></label>
            <select
              id="pc-dept"
              className="form-select"
              value={form.department}
              onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
            >
              {HARAMAYA_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <OwnerPhotoField
            value={form.ownerPhoto}
            onChange={(val) => setForm((p) => ({ ...p, ownerPhoto: val }))}
            required
          />

          <div className="form-group full" style={{ marginTop: 8 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: 'var(--hu-green)', borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
              Computer Information
            </h2>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pc-type">Computer Type <span className="req">*</span></label>
            <select
              id="pc-type"
              className="form-select"
              value={form.computerType}
              onChange={(e) => setForm((p) => ({ ...p, computerType: e.target.value }))}
              required
            >
              <option value="Laptop">Laptop</option>
              <option value="Desktop">Desktop</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pc-brand">Computer Brand <span className="req">*</span></label>
            <select
              id="pc-brand"
              className="form-select"
              value={form.brand}
              onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
              required
            >
              {COMPUTER_BRANDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {form.brand === 'Other' && (
            <div className="form-group full">
              <label className="form-label" htmlFor="pc-custom-brand">Specify Brand <span className="req">*</span></label>
              <input
                id="pc-custom-brand"
                className="form-input"
                placeholder="Enter computer manufacturer name"
                value={form.customBrand}
                onChange={(e) => setForm((p) => ({ ...p, customBrand: e.target.value }))}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="pc-model">Computer Model <span className="req">*</span></label>
            <input
              id="pc-model"
              className="form-input"
              placeholder="e.g. Latitude 5420 / MacBook Pro 14"
              value={form.model}
              onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pc-serial">Serial Number <span className="req">*</span></label>
            <input
              id="pc-serial"
              className="form-input mono"
              placeholder="Manufacturer S/N (e.g. ABC123456)"
              value={form.serialNumber}
              onChange={(e) => setForm((p) => ({ ...p, serialNumber: e.target.value }))}
              required
            />
            <span className="form-hint">Must be unique and match the physical hardware label.</span>
          </div>

          <div className="form-group full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            <Link to="/owner/dashboard" className="btn btn-secondary">
              Cancel
            </Link>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Laptop size={16} />
              {submitting ? 'Submitting...' : 'Submit Registration'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
