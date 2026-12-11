import { Save } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { HARAMAYA_DEPARTMENTS } from '../../utils/constants.js';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    department: user?.department || HARAMAYA_DEPARTMENTS[0],
  });
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavingProfile(true);
    try {
      await updateProfile({
        ...(user.role === 'admin' ? { fullName: form.fullName } : {}),
        email: form.email,
        phoneNumber: form.phoneNumber,
        department: form.department,
      });
      showToast('Profile information updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await updateProfile({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
      showToast('Password updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile Settings</h1>
          <p className="page-desc">Manage your contact information and account security.</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: 14 }}>Account & Contact Details</h2>
        <form onSubmit={handleProfileSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label">University ID (Permanent)</label>
            <input type="text" className="form-input mono" value={user?.universityId || ''} disabled />
          </div>

          <div className="form-group">
            <label className="form-label">Role</label>
            <input
              type="text"
              className="form-input"
              value={user?.role === 'admin' ? 'System Administrator' : 'PC Owner'}
              disabled
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-name">Full Name</label>
            <input
              id="prof-name"
              type="text"
              className="form-input"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              disabled={user?.role !== 'admin'}
            />
            {user?.role !== 'admin' && (
              <span className="form-hint">Contact an administrator to correct your official name.</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-email">Email Address</label>
            <input
              id="prof-email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-phone">Phone Number</label>
            <input
              id="prof-phone"
              type="tel"
              className="form-input"
              value={form.phoneNumber}
              onChange={(e) => setForm((p) => ({ ...p, phoneNumber: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-dept">Department</label>
            <select
              id="prof-dept"
              className="form-select"
              value={form.department}
              onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
            >
              {HARAMAYA_DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group full" style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={16} />
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: 14 }}>Change Password</h2>
        <form onSubmit={handlePasswordSubmit} className="form-grid">
          <div className="form-group full">
            <label className="form-label" htmlFor="curr-pw">Current Password</label>
            <input
              id="curr-pw"
              type="password"
              className="form-input"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="new-pw">New Password</label>
            <input
              id="new-pw"
              type="password"
              className="form-input"
              minLength={6}
              value={passwords.newPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="conf-pw">Confirm New Password</label>
            <input
              id="conf-pw"
              type="password"
              className="form-input"
              minLength={6}
              value={passwords.confirmNewPassword}
              onChange={(e) => setPasswords((p) => ({ ...p, confirmNewPassword: e.target.value }))}
              required
            />
          </div>
          <div className="form-group full" style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-secondary" disabled={savingPassword}>
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
