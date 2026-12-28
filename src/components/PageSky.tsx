/** Franja de playa detrás del título de cada pantalla interior. */
export function PageSky() {
  return (
    <svg
      className="page-sky"
      viewBox="0 0 390 190"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="page-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sky-top" />
          <stop offset="0.7" className="sky-mid" />
          <stop offset="1" className="sky-low" />
        </linearGradient>
      </defs>
      <rect width="390" height="156" fill="url(#page-sky)" />
      <g className="page-sun">
        <circle cx="318" cy="142" r="46" opacity="0.2" />
        <circle cx="318" cy="142" r="30" />
      </g>
      <rect y="150" width="390" height="40" className="page-sea" />
      <path
        className="foam"
        d="M0 166c50-12 88 8 140 0s92-16 140-6 80 4 110-4v34H0z"
      />
      <path
        className="page-shore"
        d="M0 173c50-12 88 8 140 0s92-16 140-6 80 4 110-4v34H0z"
      />
    </svg>
  );
}
