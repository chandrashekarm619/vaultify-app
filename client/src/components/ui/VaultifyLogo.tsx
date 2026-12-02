/**
 * Vaultify Shield + Lock Logo
 * Matches the geometric rounded aesthetic and crisp stroke proportions of Fernly's Logo atom.
 */
export function VaultifyLogo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Shield outline */}
      <path d="M18 3.5L6.5 8v8.4c0 7.4 4.9 13.7 11.5 16.1 6.6-2.4 11.5-8.7 11.5-16.1V8L18 3.5Z" />
      {/* Lock body */}
      <rect x="13" y="16.2" width="10" height="7.8" rx="2.4" fill="currentColor" fillOpacity="0.14" />
      {/* Lock shackle */}
      <path d="M14.8 16.2v-2.4a3.2 3.2 0 0 1 6.4 0v2.4" />
      {/* Keyhole dot */}
      <circle cx="18" cy="20" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}
