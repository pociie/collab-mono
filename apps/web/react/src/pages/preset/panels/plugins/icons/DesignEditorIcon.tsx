export function DesignEditorIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Dashed selection rectangle */}
      <rect
        x="6"
        y="5"
        width="36"
        height="36"
        rx="2"
        stroke="#9B9693"
        strokeWidth="1.5"
        strokeDasharray="4 2.5"
        fill="none"
      />
      {/* Corner handles */}
      <rect
        x="3"
        y="2"
        width="6"
        height="6"
        rx="1.5"
        fill="#EDE7DF"
        stroke="#9B9693"
        strokeWidth="1"
      />
      <rect
        x="39"
        y="2"
        width="6"
        height="6"
        rx="1.5"
        fill="#EDE7DF"
        stroke="#9B9693"
        strokeWidth="1"
      />
      <rect
        x="3"
        y="38"
        width="6"
        height="6"
        rx="1.5"
        fill="#EDE7DF"
        stroke="#9B9693"
        strokeWidth="1"
      />
      <rect
        x="39"
        y="38"
        width="6"
        height="6"
        rx="1.5"
        fill="#EDE7DF"
        stroke="#9B9693"
        strokeWidth="1"
      />

      {/* ── Content inside selection box ── */}

      {/* Letter T */}
      {/* T crossbar */}
      <rect x="11" y="9" width="16" height="3" rx="1.5" fill="#1C1917" />
      {/* T stem */}
      <rect x="17.5" y="12" width="3" height="14" rx="1.5" fill="#1C1917" />

      {/* Orange circle (top-right) */}
      <circle cx="35" cy="13" r="6" fill="#D97748" />

      {/* Blue square (bottom-left) */}
      <rect x="11" y="29" width="10" height="10" rx="1.5" fill="#4A90D9" />

      {/* Green triangle (bottom-right) */}
      <polygon points="24,39 31,27 38,39" fill="#5BA85A" />

      {/* ── Diagonal pencil (overlaps bottom-right corner) ── */}
      <g transform="rotate(-45, 46, 44)">
        {/* Eraser / top cap */}
        <rect x="44" y="34" width="4" height="4" rx="1" fill="#B0ABAA" />
        {/* Pencil body */}
        <rect x="44" y="38" width="4" height="14" fill="#1C1917" />
        {/* Pencil tip */}
        <polygon points="44,52 48,52 46,56" fill="#EFCF8C" />
      </g>
    </svg>
  );
}
