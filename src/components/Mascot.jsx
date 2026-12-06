/** 雲朵列車長：原創吉祥物（純 SVG） */
export function Mascot({ size = 64, className = '' }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
      <g stroke="#1c2a4a" strokeWidth="2.5" strokeLinejoin="round">
        <path
          d="M18 62c-8 0-13-6-13-13 0-6 4-11 10-12 1-9 8-15 17-15 6 0 11 3 14 8 2-1 4-1 6-1 9 0 16 7 16 16v1c4 2 7 6 7 10 0 3-2 6-5 6z"
          fill="#ffffff"
        />
        <path d="M24 26c2-9 10-14 20-13 9 1 15 6 16 13z" fill="#2c3e8f" />
        <path d="M20 27h44" stroke="#1c2a4a" strokeLinecap="round" />
        <circle cx="42" cy="19" r="3.5" fill="#ffd447" />
      </g>
      <circle cx="34" cy="41" r="3" fill="#1c2a4a" />
      <circle cx="52" cy="41" r="3" fill="#1c2a4a" />
      <circle cx="28" cy="49" r="3.6" fill="#ff9aa8" opacity="0.8" />
      <circle cx="58" cy="49" r="3.6" fill="#ff9aa8" opacity="0.8" />
      <path d="M38 48q5 5 10 0" fill="none" stroke="#1c2a4a" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function TrainIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="3" width="16" height="14" rx="4" fill="#f45b4f" />
      <rect x="6.5" y="6" width="11" height="5" rx="1.5" fill="#9fdcff" />
      <circle cx="8.5" cy="14" r="1.3" fill="#fff6b0" />
      <circle cx="15.5" cy="14" r="1.3" fill="#fff6b0" />
      <path d="M7 21l2-3M17 21l-2-3" stroke="#1c2a4a" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
