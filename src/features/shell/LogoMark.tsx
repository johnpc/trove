/** The smiling-envelope mark as an outline, in the current text colour — the
 * inactive Mail tab. The active tab uses the full-colour /logo.svg. */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 1024 1024" width={size} height={size} aria-hidden="true" focusable="false">
      <rect
        x="160"
        y="288"
        width="704"
        height="448"
        rx="56"
        fill="none"
        stroke="currentColor"
        strokeWidth="50"
      />
      <path
        d="M 322 452 C 400 560, 612 560, 688 452"
        fill="none"
        stroke="currentColor"
        strokeWidth="46"
        strokeLinecap="round"
      />
    </svg>
  );
}
