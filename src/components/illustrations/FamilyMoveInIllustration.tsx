export function FamilyMoveInIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 480 360" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <rect width="480" height="360" rx="24" fill="var(--color-cream-200)" />
      <circle cx="400" cy="70" r="54" fill="var(--color-brand-200)" opacity="0.6" />

      {/* house */}
      <g>
        <rect x="120" y="140" width="220" height="130" fill="white" stroke="var(--color-brand-600)" strokeWidth="4" />
        <path d="M108 150 L230 72 L352 150" stroke="var(--color-brand-600)" strokeWidth="4" strokeLinejoin="round" fill="none" />
        <rect x="212" y="190" width="36" height="80" fill="var(--color-brand-400)" />
        <circle cx="240" cy="230" r="3" fill="var(--color-cream-50)" />
        <rect x="150" y="175" width="30" height="30" fill="var(--color-brand-100)" stroke="var(--color-brand-600)" strokeWidth="2.5" />
        <rect x="280" y="175" width="30" height="30" fill="var(--color-brand-100)" stroke="var(--color-brand-600)" strokeWidth="2.5" />
      </g>

      {/* welcome mat */}
      <rect x="205" y="272" width="70" height="12" rx="3" fill="var(--color-brand-300)" />

      {/* ground line */}
      <line x1="30" y1="284" x2="450" y2="284" stroke="var(--color-brand-200)" strokeWidth="3" />

      {/* parent figure 1 */}
      <g>
        <circle cx="95" cy="248" r="15" fill="var(--color-brand-600)" />
        <path d="M76 332 C76 294 81 278 95 263 C109 278 114 294 114 332 Z" fill="var(--color-brand-600)" />
      </g>

      {/* child figure, hand-in-hand between parents */}
      <g>
        <circle cx="140" cy="262" r="11" fill="var(--color-cash-500)" />
        <path d="M126 332 C126 304 130 292 140 281 C150 292 154 304 154 332 Z" fill="var(--color-cash-500)" />
      </g>

      {/* parent figure 2, holding a set of keys up */}
      <g>
        <circle cx="185" cy="248" r="15" fill="var(--color-brand-400)" />
        <path d="M166 332 C166 294 171 278 185 263 C199 278 204 294 204 332 Z" fill="var(--color-brand-400)" />
        <path d="M185 258 L210 232" stroke="var(--color-brand-400)" strokeWidth="9" strokeLinecap="round" />
      </g>

      {/* key dangling from raised hand */}
      <g transform="translate(214,224) rotate(25)">
        <circle cx="0" cy="0" r="8" fill="none" stroke="var(--color-cash-600)" strokeWidth="5" />
        <rect x="7" y="-3" width="22" height="6" fill="var(--color-cash-600)" />
        <rect x="24" y="3" width="5" height="7" fill="var(--color-cash-600)" />
      </g>

      {/* moving box, lower right */}
      <g transform="translate(330,250)">
        <rect x="0" y="0" width="54" height="40" fill="var(--color-brand-100)" stroke="var(--color-brand-600)" strokeWidth="3" />
        <path d="M0 0 L27 16 L54 0" stroke="var(--color-brand-600)" strokeWidth="3" fill="none" />
        <line x1="27" y1="16" x2="27" y2="40" stroke="var(--color-brand-600)" strokeWidth="2" />
      </g>

      {/* warm sparkle accents */}
      <circle cx="60" cy="90" r="5" fill="var(--color-brand-300)" />
      <circle cx="420" cy="180" r="4" fill="var(--color-cash-400)" />
      <circle cx="390" cy="260" r="6" fill="var(--color-brand-300)" />
    </svg>
  );
}
