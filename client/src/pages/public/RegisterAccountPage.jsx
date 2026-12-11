import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { HARAMAYA_DEPARTMENTS } from '../../utils/constants.js';

export function RegisterAccountPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    universityId: '',
    email: '',
    phoneNumber: '',
    department: HARAMAYA_DEPARTMENTS[0],
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        fullName: form.fullName,
        universityId: form.universityId,
        email: form.email,
        phoneNumber: form.phoneNumber,
        department: form.department,
        password: form.password,
      });
      showToast(`Account created! Welcome to HU-PCReg, ${user.fullName}.`);
      navigate('/owner/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 40, paddingBottom: 60, maxWidth: 680 }}>
      <div className="card">
        <div style={{ marginBottom: 22 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800 }}>Create PC Owner Account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>
            For Haramaya University students and staff members registering personal computers.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-fullName">
              Full Name <span className="req">*</span>
            </label>
            <input
              id="reg-fullName"
              type="text"
              className="form-input"
              placeholder="e.g. Abduljewad Edres"
              value={form.fullName}
              onChange={handleChange('fullName')}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-univId">
              University ID Number <span className="req">*</span>
            </label>
            <input
              id="reg-univId"
              type="text"
              className="form-input mono"
              placeholder="e.g. HU/SE/0001/18"
              value={form.universityId}
              onChange={handleChange('universityId')}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              Email Address <span className="req">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              className="form-input"
              placeholder="user@haramaya.edu.et"
              value={form.email}
              onChange={handleChange('email')}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">
              Phone Number <span className="req">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              className="form-input"
              placeholder="+2519XXXXXXXX"
              value={form.phoneNumber}
              onChange={handleChange('phoneNumber')}
              required
            />
          </div>

          <div className="form-group full">
            <label className="form-label" htmlFor="reg-dept">
              Department / Unit <span className="req">*</span>
            </label>
            <select
              id="reg-dept"
              className="form-select"
              value={form.department}
              onChange={handleChange('department')}
              required
            >
              {HARAMAYA_DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password <span className="req">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              className="form-input"
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={handleChange('password')}
              minLength={6}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">
              Confirm Password <span className="req">*</span>
            </label>
            <input
              id="reg-confirm"
              type="password"
              className="form-input"
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              minLength={6}
              required
            />
          </div>

          <div className="form-group full" style={{ marginTop: 6 }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              <UserPlus size={18} />
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </div>
        </form>

        <div style={{ marginTop: 18, textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ fontWeight: 600 }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
