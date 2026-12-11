import { Link, NavLink, Outlet } from 'react-router-dom';
import { ThemeToggleButton } from '../components/ThemeToggleButton.jsx';
import { UniversityCrest } from '../components/UniversityCrest.jsx';
import { useAuth } from '../hooks/useAuth.js';

export function PublicLayout() {
  const { user } = useAuth();
  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/owner/dashboard';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="pub-header no-print">
        <div className="container pub-header-inner">
          <Link to="/" className="brand-link">
            <UniversityCrest size={38} />
            <div>
              <span className="brand-name">HU-PCReg</span>
              <span className="brand-sub">Haramaya University PC Registration</span>
            </div>
          </Link>

          <nav className="pub-nav" aria-label="Main navigation">
            <NavLink to="/" end className={({ isActive }) => `pub-nav-link pub-nav-hide-sm ${isActive ? 'active' : ''}`}>
              Home
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => `pub-nav-link pub-nav-hide-sm ${isActive ? 'active' : ''}`}>
              About & Guide
            </NavLink>
            <ThemeToggleButton />
            {user ? (
              <Link to={dashboardPath} className="btn btn-primary btn-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary btn-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Create Account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer
        className="no-print"
        style={{
          background: '#0f172a',
          color: 'rgba(255,255,255,0.82)',
          padding: '28px 0',
          marginTop: 'auto',
          borderTop: '3px solid #f59e0b',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            fontSize: 13.5,
          }}
        >
          <div>
            <strong style={{ color: '#ffffff' }}>HU-PCReg</strong> — Haramaya University Personal Computer Registration System
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 }}>
              "Register Once. Identify Instantly. Manage Securely."
            </div>
          </div>
          <div style={{ display: 'flex', gap: 18 }}>
            <Link to="/about" style={{ color: '#fde68a' }}>
              Registration Instructions
            </Link>
            <Link to="/login" style={{ color: '#ffffff' }}>
              Portal Login
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
