export function OwnerPhotoAvatar({ photo, name = '', size = 40, rounded = 10 }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (photo) {
    return (
      <img
        src={photo}
        alt={`${name || 'PC Owner'} photo`}
        style={{
          width: size,
          height: size,
          borderRadius: rounded,
          objectFit: 'cover',
          border: '1px solid var(--border-strong)',
          background: '#ffffff',
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      aria-label={`${name || 'PC Owner'} placeholder`}
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        background: 'var(--hu-green-soft)',
        border: '1px solid var(--hu-green-border)',
        color: 'var(--hu-green)',
        fontWeight: 700,
        fontSize: Math.max(12, Math.round(size * 0.34)),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {initials || 'HU'}
    </div>
  );
}
