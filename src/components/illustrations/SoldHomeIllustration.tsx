/** A sold home with a "SOLD" yard sign, a moving box and a key on a tag: "keys handed over". */
export function SoldHomeIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 360"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Illustration of a sold home with a SOLD sign, a moving box and a house key"
    >
      <rect width="480" height="360" rx="24" fill="#F4ECDD" />

      {/* sun */}
      <circle cx="392" cy="78" r="30" fill="#FDE7DC" />

      {/* house */}
      <rect x="190" y="150" width="200" height="130" fill="white" stroke="#203D9E" strokeWidth="5" />
      <path d="M176 160 L290 82 L404 160" stroke="#203D9E" strokeWidth="5" strokeLinejoin="round" fill="none" />
      <rect x="272" y="200" width="38" height="80" rx="3" fill="#E2531F" />
      <circle cx="301" cy="242" r="3" fill="white" />
      <rect x="212" y="178" width="34" height="34" fill="#EEF1FB" stroke="#203D9E" strokeWidth="3" />
      <rect x="336" y="178" width="34" height="34" fill="#EEF1FB" stroke="#203D9E" strokeWidth="3" />

      {/* ground */}
      <line x1="40" y1="280" x2="440" y2="280" stroke="#E3D5BB" strokeWidth="4" strokeLinecap="round" />

      {/* SOLD yard sign */}
      <rect x="92" y="150" width="8" height="130" fill="#203D9E" />
      <rect x="96" y="160" width="74" height="7" fill="#203D9E" />
      <rect x="104" y="172" width="66" height="40" rx="4" fill="white" stroke="#E2531F" strokeWidth="4" />
      <text x="137" y="199" textAnchor="middle" fontSize="18" fontWeight="800" fill="#E2531F" fontFamily="system-ui, sans-serif">
        SOLD
      </text>

      {/* moving box */}
      <rect x="380" y="236" width="56" height="44" fill="#E9C99A" stroke="#B8863F" strokeWidth="3" />
      <line x1="380" y1="252" x2="436" y2="252" stroke="#B8863F" strokeWidth="3" />

      {/* key on a tag */}
      <g transform="translate(118,300) rotate(-12)">
        <circle cx="0" cy="0" r="11" fill="none" stroke="#203D9E" strokeWidth="5" />
        <rect x="10" y="-3.5" width="40" height="7" rx="2" fill="#203D9E" />
        <rect x="40" y="3" width="6" height="9" fill="#203D9E" />
        <rect x="29" y="3" width="6" height="7" fill="#203D9E" />
        <path d="M-9 -7 L-30 -22" stroke="#B8463A" strokeWidth="2" />
        <rect x="-50" y="-36" width="26" height="18" rx="3" fill="#E2531F" transform="rotate(30 -37 -27)" />
      </g>

      {/* accents */}
      <circle cx="70" cy="96" r="5" fill="#E2531F" opacity="0.5" />
      <circle cx="440" cy="190" r="6" fill="#203D9E" opacity="0.25" />
    </svg>
  );
}
