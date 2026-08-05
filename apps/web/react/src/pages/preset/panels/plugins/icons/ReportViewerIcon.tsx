export function ReportViewerIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Page frame */}
      <rect
        x="5"
        y="4"
        width="46"
        height="48"
        rx="2.5"
        fill="white"
        stroke="#1C1917"
        strokeWidth="1.5"
      />
      {/* Section divider */}
      <line x1="5" y1="28" x2="51" y2="28" stroke="#EDE7DF" strokeWidth="1" />

      {/* ── Pie chart (top-left) ── */}
      {/* Background circle */}
      <circle cx="19" cy="17" r="11" fill="#EDE7DF" />
      {/* Orange slice  ~0° → 120° (top → lower-right) */}
      <path d="M19 17 L30 17 A11 11 0 0 1 13.5 26.5 Z" fill="#D97748" />
      {/* Blue slice ~120° → 240° */}
      <path d="M19 17 L13.5 26.5 A11 11 0 0 1 13.5 7.5 Z" fill="#4A90D9" />
      {/* Green slice ~240° → 320° */}
      <path d="M19 17 L13.5 7.5 A11 11 0 0 1 27.6 11.5 Z" fill="#5BA85A" />
      {/* Dark slice remaining */}
      <path d="M19 17 L27.6 11.5 A11 11 0 0 1 30 17 Z" fill="#4B4744" />

      {/* Legend marks (top-right) */}
      <rect x="34" y="9" width="8" height="3.5" rx="1" fill="#D97748" />
      <rect x="34" y="14" width="8" height="3.5" rx="1" fill="#4A90D9" />
      <rect x="34" y="19" width="8" height="3.5" rx="1" fill="#5BA85A" />
      <rect x="34" y="24" width="5" height="3.5" rx="1" fill="#4B4744" />

      {/* ── Bar chart (bottom) ── */}
      {/* Baseline */}
      <line x1="9" y1="48" x2="47" y2="48" stroke="#1C1917" strokeWidth="1" strokeLinecap="round" />
      {/* Bars (different heights) */}
      <rect x="11" y="43" width="7" height="5" rx="1" fill="#C5BDB6" />
      <rect x="21" y="37" width="7" height="11" rx="1" fill="#5BA85A" />
      <rect x="31" y="32" width="7" height="16" rx="1" fill="#4A90D9" />
      <rect x="41" y="40" width="7" height="8" rx="1" fill="#D97748" />
    </svg>
  );
}
