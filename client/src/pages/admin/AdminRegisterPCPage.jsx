import { AlertTriangle, CheckCircle2, Copy, Laptop, PlusCircle, Printer, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OwnerPhotoAvatar } from '../../components/OwnerPhotoAvatar.jsx';
import { OwnerPhotoField } from '../../components/OwnerPhotoField.jsx';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useToast } from '../../hooks/useToast.js';
import { apiRequest } from '../../services/api.js';
import { COMPUTER_BRANDS, HARAMAYA_DEPARTMENTS } from '../../utils/constants.js';

export function AdminRegisterPCPage() {
  const { showToast } = useToast();

  const [form, setForm] = useState({
    universityId: '',
    fullName: '',
    phoneNumber: '',
    department: HARAMAYA_DEPARTMENTS[0],
    ownerPhoto: null,
    computerType: 'Laptop',
    brand: 'Dell',
    customBrand: '',
    model: '',
    serialNumber: '',
    approveImmediately: true,
  });

  const [lookingUp, setLookingUp] = useState(false);
  const [existingPcConflict, setExistingPcConflict] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdRecord, setCreatedRecord] = useState(null);

  useEffect(() => {
    const trimmed = form.universityId.trim();
    if (trimmed.length < 3) {
      return undefined;
    }

    let active = true;
    const timer = setTimeout(() => {
      apiRequest(`/admin/users/lookup/${encodeURIComponent(trimmed)}`)
        .then((res) => {
          if (!active) return;
          setExistingPcConflict(res.hasExistingPc ? res.existingRegistration : null);
        })
        .catch(() => {
          // Backend still enforces uniqueness on submit
        });
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.universityId]);

  const handleLookupOwner = async () => {
    if (!form.universityId.trim()) return;
    setLookingUp(true);
    try {
      const res = await apiRequest(
        `/admin/users/lookup/${encodeURIComponent(form.universityId.trim())}`
      );
      setExistingPcConflict(res.hasExistingPc ? res.existingRegistration : null);

      if (res.hasExistingPc && res.existingRegistration) {
        showToast(
          `University ID already has a registered PC (${res.existingRegistration.registrationId}).`,
          'error'
        );
      }

      if (res.found && res.user) {
        setForm((p) => ({
          ...p,
          universityId: res.user.universityId,
          fullName: res.user.fullName,
          phoneNumber: res.user.phoneNumber,
          department: res.user.department,
        }));
        if (!res.hasExistingPc) {
          showToast(`Found existing owner: ${res.user.fullName}`);
        }
      } else if (!res.hasExistingPc) {
        showToast('University ID is available — no existing user or PC found.', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLookingUp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (existingPcConflict) {
      setError(
        `University ID "${form.universityId.trim().toUpperCase()}" already has a registered PC (${existingPcConflict.registrationId}). Only one PC may be registered per University ID.`
      );
      return;
    }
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
      const res = await apiRequest('/admin/registrations', {
        method: 'POST',
        body: {
          universityId: form.universityId,
          fullName: form.fullName,
          phoneNumber: form.phoneNumber,
          department: form.department,
          ownerPhoto: form.ownerPhoto,
          computerType: form.computerType,
          brand: finalBrand,
          model: form.model,
          serialNumber: form.serialNumber,
          approveImmediately: form.approveImmediately,
        },
      });
      setCreatedRecord(res.registration);
      showToast(`Registered ${res.registration.registrationId}`);
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setCreatedRecord(null);
    setExistingPcConflict(null);
    setError('');
    setForm((p) => ({
      ...p,
      universityId: '',
      fullName: '',
      phoneNumber: '',
      ownerPhoto: null,
      model: '',
      serialNumber: '',
      customBrand: '',
    }));
  };

  if (createdRecord) {
    return (
      <div className="card" style={{ maxWidth: 700, margin: '0 auto' }}>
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
            <h1 style={{ fontSize: 22, fontWeight: 800 }}>PC Registered on Behalf of Owner</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              Record saved in MongoDB with an automatically generated Registration ID.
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
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>
              Unique Registration ID
            </div>
            <div className="mono" style={{ fontSize: 24, fontWeight: 800, color: '#1e3a8a', marginTop: 2 }}>
              {createdRecord.registrationId}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <StatusBadge status={createdRecord.registrationStatus} />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={async () => {
                await navigator.clipboard.writeText(createdRecord.registrationId);
                showToast('Copied Registration ID');
              }}
            >
              <Copy size={14} /> Copy ID
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <OwnerPhotoAvatar photo={createdRecord.ownerPhoto} name={createdRecord.fullName} size={68} />
          <div style={{ fontSize: 14 }}>
            <strong>Owner:</strong> {createdRecord.fullName} (<span className="mono">{createdRecord.universityId}</span>)
            <br />
            <strong>Computer:</strong> {createdRecord.computerType} — {createdRecord.brand} {createdRecord.model} (S/N:{' '}
            <span className="mono">{createdRecord.serialNumber}</span>)
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {createdRecord.registrationStatus === 'approved' && (
            <Link to={`/admin/registrations/${createdRecord._id}/certificate`} className="btn btn-primary">
              <Printer size={16} /> Print Confirmation Certificate
            </Link>
          )}
          <Link to={`/admin/registrations/${createdRecord._id}`} className="btn btn-secondary">
            Open Record Details
          </Link>
          <button type="button" className="btn btn-secondary" onClick={resetForm}>
            <PlusCircle size={16} /> Register Another PC
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 840 }}>
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="page-title">Administrator-Assisted PC Registration</h1>
          <p className="page-desc">
            Register a personal computer on behalf of a student or staff member. Only one PC may be registered per University ID.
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
              Owner Details &amp; Photo
            </h2>
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="adm-univId">
              University ID Number <span className="req">*</span>
            </label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                id="adm-univId"
                className="form-input mono"
                style={{ flex: 1, minWidth: 220 }}
                placeholder="e.g. HU/SE/0001/18"
                value={form.universityId}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((p) => ({ ...p, universityId: val }));
                  if (val.trim().length < 3) {
                    setExistingPcConflict(null);
                  }
                }}
                required
              />
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleLookupOwner}
                disabled={lookingUp || !form.universityId.trim()}
              >
                <Search size={15} />
                {lookingUp ? 'Checking...' : 'Check ID & Auto-fill'}
              </button>
            </div>
            <span className="form-hint">
              The system verifies that this University ID has not already been used to register another PC.
            </span>

            {existingPcConflict && (
              <div className="alert alert-error" style={{ marginTop: 8 }}>
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ flex: 1 }}>
                  <strong>Duplicate University ID Blocked:</strong> A personal computer (
                  <span className="mono">{existingPcConflict.registrationId}</span> — {existingPcConflict.brand}{' '}
                  {existingPcConflict.model}, status: <strong>{existingPcConflict.registrationStatus}</strong>) is already
                  registered under this University ID. One University ID number can register only one PC.{' '}
                  <Link
                    to={`/admin/registrations/${existingPcConflict._id}`}
                    style={{ fontWeight: 700, color: '#991b1b', textDecoration: 'underline' }}
                  >
                    View Existing Record
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adm-fullName">Owner Full Name <span className="req">*</span></label>
            <input
              id="adm-fullName"
              className="form-input"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adm-phone">Phone Number <span className="req">*</span></label>
            <input
              id="adm-phone"
              className="form-input"
              placeholder="+2519XXXXXXXX"
              value={form.phoneNumber}
              onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
              required
            />
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="adm-dept">Department <span className="req">*</span></label>
            <select
              id="adm-dept"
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
            <label className="form-label" htmlFor="adm-type">Computer Type <span className="req">*</span></label>
            <select
              id="adm-type"
              className="form-select"
              value={form.computerType}
              onChange={(e) => setForm((p) => ({ ...p, computerType: e.target.value }))}
            >
              <option value="Laptop">Laptop</option>
              <option value="Desktop">Desktop</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adm-brand">Brand <span className="req">*</span></label>
            <select
              id="adm-brand"
              className="form-select"
              value={form.brand}
              onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
            >
              {COMPUTER_BRANDS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {form.brand === 'Other' && (
            <div className="form-group full">
              <label className="form-label" htmlFor="adm-custom-brand">Specify Brand <span className="req">*</span></label>
              <input
                id="adm-custom-brand"
                className="form-input"
                value={form.customBrand}
                onChange={(e) => setForm((p) => ({ ...p, customBrand: e.target.value }))}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="adm-model">Model <span className="req">*</span></label>
            <input
              id="adm-model"
              className="form-input"
              placeholder="e.g. EliteBook 840 G8"
              value={form.model}
              onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="adm-serial">Serial Number <span className="req">*</span></label>
            <input
              id="adm-serial"
              className="form-input mono"
              placeholder="Manufacturer S/N"
              value={form.serialNumber}
              onChange={(e) => setForm((p) => ({ ...p, serialNumber: e.target.value }))}
              required
            />
          </div>

          <div className="form-group full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 14, fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={form.approveImmediately}
                onChange={(e) => setForm((p) => ({ ...p, approveImmediately: e.target.checked }))}
              />
              Mark as <strong>Approved</strong> immediately after physical verification
            </label>
          </div>

          <div className="form-group full" style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
            <Link to="/admin/dashboard" className="btn btn-secondary">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || Boolean(existingPcConflict)}
            >
              <Laptop size={16} />
              {submitting ? 'Registering...' : 'Register Computer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
