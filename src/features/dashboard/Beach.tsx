// Los colores vienen de las variables de cada momento del día en today.css.
const petals = [0, 72, 144, 216, 288];
const slots = 10;
const frond =
  "M0 0C-14-20-44-24-66-2c-3 3-4 8-4 12 6-6 11-8 17-8-3 3-4 6-4 9 7-7 14-9 21-9-2 3-3 5-3 8C-26 4-12 1 0 0";
function Palm({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        className="trunk"
        d="M-6 0C2-60-8-120-34-166l9-5C4-124 14-62 10 0z"
      />
      <g transform="translate(-30 -169)" className="fronds">
        <path d={frond} transform="rotate(-12)" className="leaf-back" />
        <path
          d={frond}
          transform="scale(-1 1) rotate(-14)"
          className="leaf-back"
        />
        <path
          d={frond}
          transform="rotate(38) scale(1.050)"
          className="leaf-back"
        />
        <path d={frond} transform="scale(-1 1) rotate(-52)" />
        <path d={frond} transform="rotate(-48)" />
        <path d={frond} transform="scale(-1 1) rotate(20)" />
        <circle cx="-3" cy="5" r="6" className="coconut" />
        <circle cx="8" cy="6" r="5.500" className="coconut" />
      </g>
    </g>
  );
}
export function Flower({ index, open }: { index: number; open: boolean }) {
  const kind = index % 3;
  const height = [44, 32, 52][kind];
  return (
    <g className={`flower flower-${kind} ${open ? "open" : ""}`}>
      <path
        className="stem"
        d={`M0 0Q${index % 2 ? 5 : -5} ${-height / 2} 0 ${-height}`}
      />
      <path
        className="stem-leaf"
        d="M0-8C8-20 18-18 21-14 14-6 7-4 0-8M-1-14C-8-26-17-25-20-21-14-12-8-10-1-14"
      />
      <g transform={`translate(0 ${-height})`}>
        <path className="bud" d="M0 3C-6 0-5-8 0-13 5-8 6 0 0 3" />
        <g className="bloom">
          {petals.map((angle) => (
            <path
              key={angle}
              transform={`rotate(${angle})`}
              className="petal"
              d={
                kind === 1
                  ? "M0 0C-8-4-8-15 0-17 6-14 6-5 0 0"
                  : "M0 0C-12-5-11-18-4-18-2-20 2-20 4-18 11-18 12-5 0 0"
              }
            />
          ))}
          <circle r={kind === 1 ? 4.5 : 3.5} className="heart" />
          {kind !== 1 && <path className="stamen" d="M0 0 7-11" />}
        </g>
      </g>
    </g>
  );
}
export function Beach({ done, total }: { done: number; total: number }) {
  const count = Math.min(total, slots);
  // Con más de diez hábitos, el jardín muestra la proporción cumplida.
  const open = total > slots ? Math.floor((done / total) * slots) : done;
  return (
    <svg
      className="beach"
      viewBox="0 0 390 350"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={
        total
          ? `Playa con ${done} de ${total} flores abiertas`
          : "Playa tropical"
      }
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sky-top" />
          <stop offset="0.600" className="sky-mid" />
          <stop offset="1" className="sky-low" />
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="sea-far" />
          <stop offset="1" className="sea-near" />
        </linearGradient>
      </defs>
      <rect width="390" height="205" fill="url(#sky)" />
      <g className="stars">
        {[
          [30, 120],
          [66, 30],
          [118, 138],
          [150, 60],
          [186, 112],
          [214, 34],
          [236, 146],
          [262, 84],
          [92, 168],
          [196, 166],
          [16, 58],
          [330, 30],
        ].map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 3 ? 1.2 : 2} />
        ))}
      </g>
      <g className="sun">
        <circle r="58" opacity="0.160" />
        <circle r="42" opacity="0.250" />
        <circle r="28" />
      </g>
      <g className="clouds">
        <path
          transform="translate(0 20)"
          d="M20 158h74c8 0 8-13-2-13-2-12-19-14-25-5-7-9-22-5-22 5-9-4-17 1-17 7-9-1-13 6-8 6"
        />
        <path
          d="M196 132h50c7 0 7-10-1-10-2-10-15-11-19-4-6-7-17-3-17 4-9-2-19 5-13 10"
          transform="translate(-44 36)"
        />
      </g>
      <path
        className="island-far"
        d="M0 205c18-20 44-25 66-14 16-10 40-2 54 14z"
      />
      <path
        className="island"
        d="M250 205c26-12 44-30 72-26 26-14 52-4 68 6v20z"
      />
      <rect y="204" width="390" height="100" fill="url(#sea)" />
      <g className="glints">
        <path d="M162 214h56M172 222h36M152 231h30M196 231h34M178 241h26M60 226h26M276 236h32M30 244h34M250 219h18" />
      </g>
      <path
        className="boat"
        d="M88 214h30l-6 8H94zM102 188v24H88zM105 194l12 18h-12z"
      />
      <path
        className="foam"
        d="M0 264c50-14 88 8 140-2s92-20 140-8 80 4 110-6v40H0z"
      />
      <path
        className="sand"
        d="M0 272c50-14 88 8 140-2s92-20 140-8 80 4 110-6v94H0z"
      />
      <Palm x={350} y={298} scale={0.76} />
      <path
        className="grass"
        d="M0 318c40-16 84-6 130-10s90-12 136-6 88-4 124-10v58H0z"
      />
      {Array.from({ length: count }, (_, i) => (
        <g
          key={i}
          transform={`translate(${26 + ((i + 0.5) * 300) / count} ${i % 2 ? 322 : 313}) scale(${count > 7 ? 0.85 : 1})`}
        >
          <Flower index={i} open={i < open} />
        </g>
      ))}
    </svg>
  );
}
