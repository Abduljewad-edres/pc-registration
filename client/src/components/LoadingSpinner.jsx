export function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '48px 16px' }}>
      <div
        style={{
          width: 34,
          height: 34,
          borderRadius: '50%',
          border: '3px solid #e2e8f0',
          borderTopColor: '#1d4ed8',
          animation: 'huSpin 0.8s linear infinite',
        }}
      />
      <span style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>{label}</span>
      <style>{`@keyframes huSpin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
