import type { ReactNode } from "react";
// Dibujos de 64 × 64 para los ámbitos. Se leen sobre fondos claros y oscuros.
const art: Record<string, ReactNode> = {
  health: (
    <>
      <path d="M16 10h32l-5 46H21z" fill="#eafaff" />
      <path d="M18.500 30c6-5 12 4 18 0s6-2 9 0L43 56H21z" fill="#49b9d6" />
      <circle cx="28" cy="42" r="2.500" fill="#eafaff" />
      <circle cx="36" cy="48" r="1.800" fill="#eafaff" />
      <path d="m37 26 9-22 4 1.600-9 22z" fill="#f2557a" />
    </>
  ),
  languages: (
    <>
      <path
        d="M8 12h32a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H22l-9 9v-9H8a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6z"
        fill="#f2557a"
      />
      <path
        d="M30 26h24a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6h-1v8l-9-8H30a6 6 0 0 1-6-6V32a6 6 0 0 1 6-6z"
        fill="#ffc145"
      />
      <path
        d="M33 34h18M33 41h12"
        stroke="#6b3a1e"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  university: (
    <>
      <rect x="8" y="44" width="46" height="12" rx="3" fill="#2f8f8a" />
      <rect x="12" y="32" width="44" height="12" rx="3" fill="#ffc145" />
      <rect x="6" y="20" width="44" height="12" rx="3" fill="#f2557a" />
      <path
        d="M14 26h12M20 38h12M16 50h12"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path d="M36 20V6l6 4 6-4v14z" fill="#7d5fc4" />
    </>
  ),
  projects: (
    <>
      <path d="M10 56h44l-4-18H14z" fill="#e9b872" />
      <path d="M22 38V24h4v4h4v-4h4v4h4v-4h4v14z" fill="#f3cd8f" />
      <path d="M28 56v-7a4 4 0 0 1 8 0v7z" fill="#a86a3d" />
      <path d="M32 24V6" stroke="#a86a3d" strokeWidth="2.500" />
      <path d="M33 6l14 5-14 5z" fill="#f2557a" />
    </>
  ),
  finances: (
    <>
      <rect x="18" y="6" width="28" height="9" rx="3" fill="#b0764f" />
      <path
        d="M18 15h28c7 5 8 9 8 16v18a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8V31c0-7 1-11 8-16z"
        fill="#eafaff"
      />
      <path d="M10 36h44v13a8 8 0 0 1-8 8H18a8 8 0 0 1-8-8z" fill="#ffc145" />
      <circle cx="24" cy="36" r="6" fill="#f0a52b" />
      <circle cx="38" cy="35" r="6" fill="#ffd977" />
    </>
  ),
  food: (
    <>
      <path
        d="M32 22c13 0 17 10 17 19S42 59 32 59 15 50 15 41s4-19 17-19z"
        fill="#ffb03a"
      />
      <path
        d="m20 32 24 22M18 42l16 16M28 25l20 18M44 32 20 54M46 42 30 58M36 25 16 43"
        stroke="#d97f1e"
        strokeWidth="2"
      />
      <path
        d="M32 24C22 20 18 12 20 6c5 1 8 4 9 8 0-6 1-9 3-12 2 3 3 6 3 12 1-4 4-7 9-8 2 6-2 14-12 18z"
        fill="#3f9d63"
      />
    </>
  ),
  home: (
    <>
      <path d="M16 32h32v24H16z" fill="#f3cd8f" />
      <path
        d="M4 34 32 8l28 26c-9 4-18-1-28 2-10-3-19 2-28-2z"
        fill="#b0764f"
      />
      <path d="M27 56V43a5 5 0 0 1 10 0v13z" fill="#7a4a34" />
      <circle cx="43" cy="44" r="3.500" fill="#49b9d6" />
    </>
  ),
  opportunities: (
    <>
      <path
        d="m44 6 12 12-6 6-2-2-3 8-19 25c-4 5-11 5-15 1s-4-11 1-15l25-19 8-3-2-2z"
        fill="#8fdccb"
      />
      <path d="m36 28 6 6-18 18c-3 2-6 2-8-1s-2-5 1-7z" fill="#fff3da" />
      <path
        d="m24 42 6 6"
        stroke="#f2557a"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="m46 4 14 14 2-4L50 2z" fill="#b0764f" />
    </>
  ),
  habits: (
    <>
      <path d="M32 30v30" stroke="#2f7a5c" strokeWidth="4" fill="none" />
      <path
        d="M32 52c-12 1-16-5-17-11 9-1 16 3 17 11zM32 56c10 1 15-4 16-10-9-1-15 3-16 10z"
        fill="#2f7a5c"
      />
      <circle
        cx="32"
        cy="17"
        r="8"
        fill="#f2557a"
        transform="rotate(0 32 26)"
      />
      <circle
        cx="32"
        cy="17"
        r="8"
        fill="#f2557a"
        transform="rotate(72 32 26)"
      />
      <circle
        cx="32"
        cy="17"
        r="8"
        fill="#f2557a"
        transform="rotate(144 32 26)"
      />
      <circle
        cx="32"
        cy="17"
        r="8"
        fill="#f2557a"
        transform="rotate(216 32 26)"
      />
      <circle
        cx="32"
        cy="17"
        r="8"
        fill="#f2557a"
        transform="rotate(288 32 26)"
      />
      <circle cx="32" cy="26" r="6" fill="#ffc145" />
    </>
  ),
  vision: (
    <>
      <g transform="rotate(-9 24 32)">
        <rect x="6" y="12" width="32" height="40" rx="2" fill="#fff" />
        <path d="M10 16h24v24H10z" fill="#ffb59a" />
        <circle cx="22" cy="30" r="6" fill="#fff0b8" />
        <path d="M10 32c8-4 16 4 24 0v8H10z" fill="#49b9d6" />
      </g>
      <g transform="rotate(8 44 36)">
        <rect x="30" y="18" width="28" height="36" rx="2" fill="#fffaf2" />
        <path
          d="M44 42c-8-5-9-9-7-12 2-2 5-2 7 1 2-3 5-3 7-1 2 3 1 7-7 12z"
          fill="#f2557a"
        />
      </g>
    </>
  ),
  review: (
    <>
      <circle cx="32" cy="34" r="15" fill="#ffc145" />
      <path
        d="M32 6v7M10 14l5 5M54 14l-5 5M4 36h7M53 36h7"
        stroke="#f0a52b"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M2 42c10-7 18 5 30 0s20-6 30 0v14H2z" fill="#49b9d6" />
    </>
  ),
};
export function AreaArt({ name }: { name: string }) {
  return (
    <svg className="area-art" viewBox="0 0 64 64" aria-hidden="true">
      {art[name]}
    </svg>
  );
}
