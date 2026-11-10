export function EyeIcon({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3l18 18" />
      <path d="M10.6 10.7a2 2 0 0 0 2.7 2.7" />
      <path d="M9.9 5.2A10.7 10.7 0 0 1 12 5c5 0 9 4.5 9 7 0 .9-.6 2.2-1.7 3.5" />
      <path d="M6.6 6.8C4.5 8.3 3 10.3 3 12c0 2.5 4 7 9 7 1.6 0 3.1-.5 4.4-1.2" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12c0-2.5 4-7 9-7s9 4.5 9 7-4 7-9 7-9-4.5-9-7Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}
