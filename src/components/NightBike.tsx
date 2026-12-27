/** Line-art motorbike riding right, with a headlight beam and speed lines. Decorative only. */
export function NightBike({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 130" fill="none" aria-hidden className={className}>
      <defs>
        <linearGradient id="night-bike-beam" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Headlight beam. */}
      <path d="M190 58 L260 40 L260 92 Z" fill="url(#night-bike-beam)" />

      {/* Speed lines. */}
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.6">
        <path d="M4 66 H34" />
        <path d="M12 80 H40" />
        <path d="M0 94 H26" />
      </g>

      <g stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {/* Wheels. */}
        <circle cx="70" cy="98" r="26" />
        <circle cx="70" cy="98" r="7" />
        <circle cx="186" cy="98" r="26" />
        <circle cx="186" cy="98" r="7" />

        {/* Rear swingarm and front fork. */}
        <path d="M70 98 L112 86" />
        <path d="M160 44 L186 98" />

        {/* Tail, seat and tank. */}
        <path d="M56 54 L78 58 L104 60" />
        <path d="M104 60 C110 44 138 38 152 48 L146 62 Z" />

        {/* Engine. */}
        <path d="M108 66 L146 62 L140 92 L112 92 Z" />
        <path d="M118 72 H136 M117 80 H134" />

        {/* Exhaust. */}
        <path d="M112 92 L80 104 L62 104" />

        {/* Front fairing, headlight and handlebar. */}
        <path d="M152 48 C166 40 182 46 186 58 L168 66 L146 62" />
        <circle cx="186" cy="58" r="3" fill="currentColor" />
        <path d="M150 40 L164 34" />

        {/* Rear fender. */}
        <path d="M48 82 C54 72 66 68 78 70" />
      </g>

      {/* Road. */}
      <path d="M0 126 H260" stroke="currentColor" strokeWidth="2" strokeDasharray="14 10" opacity="0.5" />
    </svg>
  );
}
