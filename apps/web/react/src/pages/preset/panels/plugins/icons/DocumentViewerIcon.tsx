export function DocumentViewerIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Document page — rounded corners except top-right (fold) */}
      <path
        d="M7 7.5C7 5.57 8.57 4 10.5 4H27L37 14V48.5C37 50.43 35.43 52 33.5 52H10.5C8.57 52 7 50.43 7 48.5V7.5Z"
        fill="white"
        stroke="#1C1917"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Page fold triangle */}
      <path
        d="M27 4L37 14H27V4Z"
        fill="#EDE7DF"
        stroke="#1C1917"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Orange content block */}
      <rect x="11" y="9" width="13" height="11" rx="1.5" fill="#D97748" />
      {/* Text lines */}
      <rect x="11" y="24.5" width="20" height="2.5" rx="1.25" fill="#C5BDB6" />
      <rect x="11" y="29.5" width="16" height="2.5" rx="1.25" fill="#C5BDB6" />
      <rect x="11" y="34.5" width="18" height="2.5" rx="1.25" fill="#C5BDB6" />
      {/* Magnifying glass circle */}
      <circle cx="38" cy="42" r="9" fill="white" stroke="#1C1917" strokeWidth="1.5" />
      {/* Handle */}
      <line
        x1="44.5"
        y1="48.5"
        x2="51"
        y2="55"
        stroke="#1C1917"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
