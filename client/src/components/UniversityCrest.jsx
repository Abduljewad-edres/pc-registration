export function UniversityCrest({ size = 38 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M32 4L56 12V30C56 44.5 45.6 55.2 32 60C18.4 55.2 8 44.5 8 30V12L32 4Z"
        fill="#1E3A8A"
        stroke="#F59E0B"
        strokeWidth="3"
      />
      <rect x="20" y="21" width="24" height="16" rx="2.5" fill="#FFFFFF" />
      <rect x="23" y="24" width="18" height="10" rx="1" fill="#0F172A" />
      <path d="M16 40H48L45 44H19L16 40Z" fill="#F59E0B" />
      <path d="M27 29L30.5 32.5L37 26" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
