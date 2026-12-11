import { ArrowRight, CheckCircle2, FileCheck2, Laptop, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import heroPcImg from '../../assets/hero-pc.svg';
import { useAuth } from '../../hooks/useAuth.js';

export function HomePage() {
  const { user } = useAuth();
  const dashboardPath = user?.role === 'admin' ? '/admin/dashboard' : '/owner/dashboard';

  return (
    <div>
      {/* Hero */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #0b132b 0%, #172554 54%, #1d4ed8 100%)',
          color: '#ffffff',
          padding: '64px 0 72px',
          borderBottom: '4px solid #f59e0b',
        }}
      >
        {/* Subtle PC illustration behind the navy/blue hero content */}
        <img
          src={heroPcImg}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'right center',
            opacity: 0.3,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        />
        {/* Soft left-to-right midnight-navy veil so written text stays crisp and prominent */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(11, 19, 43, 0.90) 0%, rgba(23, 37, 84, 0.68) 52%, rgba(29, 78, 216, 0.35) 100%)',
            pointerEvents: 'none',
          }}
        />

        <div className="container" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: 780 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 999,
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.42)',
                color: '#bae6fd',
                fontSize: 12.5,
                fontWeight: 700,
                marginBottom: 20,
              }}
            >
              HARAMAYA UNIVERSITY • OFFICIAL PC REGISTRY
            </div>

            <h1 style={{ color: '#ffffff', fontSize: 'clamp(30px, 4.5vw, 46px)', fontWeight: 800, lineHeight: 1.12 }}>
              Haramaya University Personal Computer Registration System
            </h1>

            <p style={{ fontSize: 17, color: 'rgba(255,255,255,0.88)', marginTop: 18, maxWidth: 660 }}>
              A centralized, secure digital platform for students, academic staff, and university officers to register
              personal computers, prevent duplicate serial records, and verify ownership in seconds.
            </p>

            <p
              style={{
                marginTop: 14,
                fontSize: 14.5,
                fontWeight: 700,
                color: '#fde68a',
                letterSpacing: '0.02em',
              }}
            >
              "Register Once. Identify Instantly. Manage Securely."
            </p>

            <div style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
              {user ? (
                <Link to={dashboardPath} className="btn btn-gold btn-lg">
                  Open My Dashboard
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-gold btn-lg">
                    Register Your Account
                    <ArrowRight size={18} />
                  </Link>
                  <Link
                    to="/login"
                    className="btn btn-lg"
                    style={{
                      background: 'rgba(255,255,255,0.12)',
                      color: '#ffffff',
                      borderColor: 'rgba(255,255,255,0.3)',
                    }}
                  >
                    Sign In to Portal
                  </Link>
                </>
              )}
              <Link
                to="/about"
                className="btn btn-lg"
                style={{
                  background: 'transparent',
                  color: '#ffffff',
                  borderColor: 'rgba(255,255,255,0.25)',
                }}
              >
                Registration Guide
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section style={{ padding: '56px 0' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 36px' }}>
            <h2 style={{ fontSize: 28, fontWeight: 800 }}>Centralized Campus PC Identification</h2>
            <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
              Replacing disconnected paper logs with verified, instant digital records across all Haramaya University departments.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: 18,
            }}
          >
            {[
              {
                icon: Laptop,
                title: 'Online Self-Registration',
                desc: 'Students and staff create an account and submit laptop or desktop details with automatic duplicate serial detection.',
              },
              {
                icon: ShieldCheck,
                title: 'Unique Registration ID',
                desc: 'Every accepted computer receives a permanent backend-generated ID (e.g. HU-PC-2026-000001) for instant lookup.',
              },
              {
                icon: Search,
                title: 'Instant Verification',
                desc: 'Authorized university officers retrieve complete owner and hardware records in seconds using the Registration ID.',
              },
              {
                icon: FileCheck2,
                title: 'Printable Confirmation',
                desc: 'Approved registrations generate an official printable confirmation certificate with full owner and serial details.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="card">
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      background: 'var(--hu-green-soft)',
                      color: 'var(--hu-green)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={22} />
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>{item.title}</h3>
                  <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Workflow Steps */}
      <section style={{ padding: '48px 0 64px', background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
        <div className="container">
          <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 24 }}>How Registration Works</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
            }}
          >
            {[
              { step: '01', title: 'Create Account', text: 'Sign up using your Haramaya University ID, department, email, and phone number.' },
              { step: '02', title: 'Submit PC Details', text: 'Enter computer type, brand, model, and manufacturer serial number.' },
              { step: '03', title: 'Admin Verification', text: 'Authorized officers verify the serial number and approve your registration.' },
              { step: '04', title: 'Print Confirmation', text: 'Retrieve your permanent HU-PC ID and print your official confirmation.' },
            ].map((w) => (
              <div
                key={w.step}
                style={{
                  padding: 20,
                  borderRadius: 12,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-muted)',
                }}
              >
                <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--hu-gold-dark)' }}>
                  STEP {w.step}
                </div>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 6, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={16} color="var(--hu-green)" />
                  {w.title}
                </div>
                <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
