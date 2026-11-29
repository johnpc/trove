/** The smiling-envelope mark as an outline, in the current text colour — the
 * inactive Mail tab. The active tab uses the full-colour /logo.svg. */
export function LogoMark({ size = 26 }: { size?: number }) {
  return (
    <svg viewBox="0 0 1024 1024" width={size} height={size} aria-hidden="true" focusable="false">
      <rect
        x="212"
        y="312"
        width="600"
        height="400"
        rx="64"
        fill="none"
        stroke="currentColor"
        strokeWidth="54"
      />
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="46"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 238 342 L 436 512" />
        <path d="M 786 342 L 588 512" />
        <path d="M 410 556 Q 512 650 614 556" />
      </g>
    </svg>
  );
}
