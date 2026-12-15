export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true">
      <rect width="34" height="34" rx="10" fill="#ff5a3c" />
      <circle cx="14" cy="17" r="8" fill="#fff" />
      <path d="M14 17m-4 0a4 4 0 1 1 4 4" stroke="#ff5a3c" strokeWidth="2" fill="none" />
      <path
        d="M21 21q5-1 6-6M24 15l3 0"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
