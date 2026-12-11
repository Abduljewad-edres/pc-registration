import {
  CheckSquare,
  ClipboardList,
  FileBarChart2,
  Home,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ThemeToggleButton } from '../components/ThemeToggleButton.jsx';
import { UniversityCrest } from '../components/UniversityCrest.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === 'admin';

  const ownerLinks = [
    { to: '/owner/dashboard', label: 'Owner Dashboard', icon: LayoutDashboard },
    ...(!user?.hasRegisteredPc
      ? [{ to: '/owner/register-pc', label: 'Register New PC', icon: PlusCircle }]
      : []),
    { to: '/owner/my-computers', label: 'My Registered PC', icon: Laptop },
    { to: '/owner/profile', label: 'Profile Settings', icon: UserCog },
  ];

  const adminLinks = [
    { to: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    { to: '/admin/search', label: 'Search PC by ID', icon: Search },
    { to: '/admin/pending', label: 'Pending Reviews', icon: CheckSquare },
    { to: '/admin/registrations', label: 'All Registrations', icon: ClipboardList },
    { to: '/admin/register-pc', label: 'Register PC for User', icon: PlusCircle },
    { to: '/admin/users', label: 'User Management', icon: Users },
    { to: '/admin/reports', label: 'Reports & Export', icon: FileBarChart2 },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldCheck },
    { to: '/admin/profile', label: 'Admin Profile', icon: UserCog },
  ];

  const navItems = isAdmin ? adminLinks : ownerLinks;

  const handleLogout = async () => {
    await logout();
    showToast('You have been signed out.');
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar no-print ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <UniversityCrest size={34} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#ffffff', lineHeight: 1.15 }}>
              HU-PCReg
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)' }}>
              {isAdmin ? 'Administrator Portal' : 'PC Owner Portal'}
            </div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn btn btn-ghost btn-sm"
            style={{ color: '#fff', padding: 4 }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          <div className="sidebar-section-label">
            {isAdmin ? 'Administration' : 'My Workspace'}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="sidebar-section-label">Portal</div>
          <Link to="/" className="sidebar-link" onClick={() => setSidebarOpen(false)}>
            <Home size={17} />
            <span>Public Home</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(255,255,255,0.06)',
              marginBottom: 10,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.fullName}
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: '#fde68a' }}>
              {user?.universityId}
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>
              {user?.department}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="sidebar-link"
            style={{ width: '100%', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left' }}
          >
            <LogOut size={17} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="mobile-menu-btn btn btn-secondary btn-sm"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)' }}>
              Haramaya University Personal Computer Registration System
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggleButton />
            <span
              className="badge"
              style={{
                background: isAdmin ? 'var(--hu-gold-soft)' : 'var(--hu-green-soft)',
                color: isAdmin ? 'var(--hu-gold-dark)' : 'var(--hu-green)',
              }}
            >
              {isAdmin ? 'Administrator' : 'PC Owner'}
            </span>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
