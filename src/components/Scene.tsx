// Original illustration: a bistro table under a tabebuia tree in bloom.

function blossoms() {
  // A fixed sequence, so the server and browser always draw the same tree.
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shades = ['#e58bb0', '#d95f94', '#eda9c5', '#c94a82', '#f3c4d7'];
  return Array.from({ length: 150 }, (_, i) => {
    const angle = next() * Math.PI * 2;
    const reach = Math.sqrt(next());
    return {
      x: Math.round(300 + Math.cos(angle) * reach * 185),
      y: Math.round(82 + Math.sin(angle) * reach * 78),
      r: Math.round(11 + next() * 14),
      fill: shades[i % shades.length],
    };
  });
}

const canopy = blossoms();
const fallen = [
  [352, 296], [392, 304], [420, 292], [470, 306], [214, 298], [250, 306], [586, 300], [640, 293], [170, 306],
];

export function Scene({ coverUrl }: { coverUrl: string | null }) {
  if (coverUrl) {
    return (
      <div className="scene">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={coverUrl} alt="" />
      </div>
    );
  }
  return (
    <div className="scene">
      <svg viewBox="0 0 800 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M0 282H800V320H0Z" fill="#b9d3c5" />
        <path d="M286 288c6-54-4-92-34-134l12-8c18 22 28 38 34 56 4-26 14-50 34-74l12 8c-26 40-30 88-20 152z" fill="#4a4038" />
        {canopy.map((b, i) => (
          <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={b.fill} />
        ))}
        {fallen.map(([x, y]) => (
          <ellipse key={x} cx={x} cy={y} rx="6" ry="3" fill="#d95f94" />
        ))}
        {/* Chairs */}
        <g fill="none" stroke="#134232" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M432 170c-4 24 0 44 6 62h42M438 232l-8 64M478 232l8 64" />
          <path d="M642 170c4 24 0 44-6 62h-42M636 232l8 64M596 232l-8 64" />
        </g>
        {/* Table */}
        <path d="M537 208v84M508 296q29-14 58 0" fill="none" stroke="#134232" strokeWidth="7" strokeLinecap="round" />
        <rect x="474" y="198" width="126" height="11" rx="5.5" fill="#1d5a43" />
        {/* Filter coffee in its tumbler and dabarah */}
        <path d="M492 190h38l-4 8h-30z" fill="#8f9f97" />
        <path d="M500 168h22l-3 24h-16z" fill="#c3cfc9" />
        <ellipse cx="511" cy="168" rx="11" ry="3" fill="#5b3a26" />
        {/* Plate */}
        <path d="M544 192h46q-6 6-23 6t-23-6z" fill="#fff" />
        <path d="M552 192q3-12 15-12t15 12z" fill="#e3a13a" />
      </svg>
    </div>
  );
}
