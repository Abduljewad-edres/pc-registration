import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge.jsx';

export function AboutPage() {
  return (
    <div className="container" style={{ paddingTop: 36, paddingBottom: 56, maxWidth: 940 }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800 }}>About HU-PCReg & Registration Instructions</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: 16 }}>
          Official guide for Haramaya University students, staff, and system administrators.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 10 }}>System Purpose</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14.5 }}>
            HU-PCReg (Haramaya University Personal Computer Registration System) provides a centralized, secure platform
            to register, identify, manage, and verify personal computers belonging to Haramaya University community members.
            Every accepted computer is assigned a permanent unique registration ID in the format{' '}
            <code className="mono" style={{ background: 'var(--surface-muted)', padding: '2px 6px', borderRadius: 4 }}>
              HU-PC-YYYY-000001
            </code>.
          </p>
        </div>

        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>Registration Instructions for Students & Staff</h2>
          <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--text-secondary)', fontSize: 14.5 }}>
            <li>
              <strong>Create an Account:</strong> Click <Link to="/register">Create Account</Link> and provide your full name,
              University ID (e.g., <span className="mono">HU/SE/0001/18</span>), institutional or personal email, active phone number, and department.
            </li>
            <li>
              <strong>Locate Your Serial Number:</strong> Find the manufacturer serial number on the underside of your laptop,
              inside BIOS/UEFI, or on the desktop chassis label. Duplicate serial numbers cannot be registered twice.
            </li>
            <li>
              <strong>Submit Computer Information:</strong> From your Owner Dashboard, open <em>Register New PC</em> and submit
              the computer type (Laptop or Desktop), brand, model, and serial number.
            </li>
            <li>
              <strong>Administrator Verification:</strong> Self-submitted registrations begin as <strong>Pending Verification</strong>.
              Once verified by an authorized university administrator, your status changes to <strong>Approved</strong>.
            </li>
            <li>
              <strong>Print Confirmation:</strong> After approval, open the registration details page to print or save your
              official Registration Confirmation Certificate.
            </li>
          </ol>
        </div>

        <div className="card">
          <h2 className="card-title" style={{ marginBottom: 12 }}>Registration Status Definitions</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { status: 'pending', text: 'Your registration was submitted and is awaiting administrator review.' },
              { status: 'approved', text: 'Officially verified and registered. Printable confirmation certificate is available.' },
              { status: 'rejected', text: 'Submission was declined by an administrator. Check the provided rejection reason.' },
              { status: 'suspended', text: 'Temporarily paused pending administrative inquiry or verification.' },
              { status: 'deactivated', text: 'Archived / no longer active. The Registration ID is permanently retired and never reassigned.' },
            ].map((row) => (
              <div key={row.status} style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 165 }}>
                  <StatusBadge status={row.status} />
                </div>
                <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{row.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
