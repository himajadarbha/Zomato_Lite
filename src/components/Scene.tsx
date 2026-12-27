// Original illustrations, one for each restaurant. A cover photo replaces them if one is set.

const ink = '#134232';

function scatter(count: number, seed: number, cx: number, cy: number, rx: number, ry: number) {
  // A fixed sequence, so the server and browser always draw the same picture.
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => {
    const angle = next() * Math.PI * 2;
    const reach = Math.sqrt(next());
    return {
      x: Math.round(cx + Math.cos(angle) * reach * rx),
      y: Math.round(cy + Math.sin(angle) * reach * ry),
      r: Math.round(11 + next() * 14),
    };
  });
}

const PINKS = ['#e58bb0', '#d95f94', '#eda9c5', '#c94a82', '#f3c4d7'];
const canopy = scatter(150, 7, 300, 82, 185, 78);
const petals = [[352, 296], [392, 304], [420, 292], [470, 306], [214, 298], [250, 306], [586, 300], [640, 293], [170, 306]];

function Table({ x = 0 }: { x?: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M537 208v84M508 296q29-14 58 0" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" />
      <rect x="474" y="198" width="126" height="11" rx="5.5" fill="#1d5a43" />
    </g>
  );
}

/** A bistro table under a tabebuia tree in bloom. */
function Bistro() {
  return (
    <>
      <path d="M286 288c6-54-4-92-34-134l12-8c18 22 28 38 34 56 4-26 14-50 34-74l12 8c-26 40-30 88-20 152z" fill="#4a4038" />
      {canopy.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={PINKS[i % PINKS.length]} />
      ))}
      {petals.map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="6" ry="3" fill="#d95f94" />
      ))}
      <g fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M432 170c-4 24 0 44 6 62h42M438 232l-8 64M478 232l8 64" />
        <path d="M642 170c4 24 0 44-6 62h-42M636 232l8 64M596 232l-8 64" />
      </g>
      <Table />
      <path d="M492 190h38l-4 8h-30z" fill="#8f9f97" />
      <path d="M500 168h22l-3 24h-16z" fill="#c3cfc9" />
      <ellipse cx="511" cy="168" rx="11" ry="3" fill="#5b3a26" />
      <path d="M544 192h46q-6 6-23 6t-23-6z" fill="#fff" />
      <path d="M552 192q3-12 15-12t15 12z" fill="#e3a13a" />
    </>
  );
}

const mustard = scatter(340, 11, 400, 272, 1200, 34);

/** A food cart beside a mustard field. */
function Bites() {
  return (
    <>
      <circle cx="210" cy="92" r="38" fill="#f0a03c" />
      <path d="M-1200 250H0Q200 226 400 246T800 238H2000V290H-1200Z" fill="#7f9c46" />
      {mustard.map((m, i) => (
        <circle key={i} cx={m.x} cy={Math.min(m.y, 292)} r={3 + (m.r % 4)} fill={i % 3 ? '#eec02d' : '#d9a514'} />
      ))}
      <g>
        <path d="M352 130v150M592 130v150" stroke={ink} strokeWidth="7" />
        <path d="M330 92h284l22 44H308z" fill="#b8412f" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${368 + i * 90} 92h38l${4 + i * 3} 44h-46z`} fill="#fff3df" />
        ))}
        <path d="M340 198h264v66H340z" fill="#1d5a43" />
        <path d="M330 188h284v14H330z" fill={ink} />
        <path d="M356 220h232v10H356z" fill="#eec02d" />
        {/* Kulchas and a pot of chole */}
        <ellipse cx="412" cy="184" rx="34" ry="6" fill="#e3b877" />
        <ellipse cx="412" cy="176" rx="31" ry="6" fill="#edc88c" />
        <ellipse cx="412" cy="168" rx="28" ry="6" fill="#e3b877" />
        <path d="M494 158h72l-8 30h-56z" fill="#8a4a2b" />
        <ellipse cx="530" cy="158" rx="36" ry="8" fill="#5b2c18" />
        <circle cx="394" cy="278" r="27" fill={ink} />
        <circle cx="394" cy="278" r="11" fill="#c3cfc9" />
        <circle cx="550" cy="278" r="27" fill={ink} />
        <circle cx="550" cy="278" r="11" fill="#c3cfc9" />
      </g>
    </>
  );
}

const lamps = [[176, 92], [246, 111], [322, 121], [400, 124], [478, 121], [554, 111], [624, 92]];

/** A highway dhaba at dusk, with a charpai and string lights. */
function Dhaba() {
  return (
    <>
      <circle cx="640" cy="54" r="22" fill="#f6e9c9" />
      <path d="M150 160h240v126H150z" fill="#a5563a" />
      <path d="M126 162l36-52h216l36 52z" fill="#7a3a28" />
      <path d="M182 196h82v90h-82z" fill="#3b2230" />
      <path d="M294 200h68v44h-68z" fill="#f4b64a" />
      <path d="M328 200v44M294 222h68" stroke="#7a3a28" strokeWidth="5" />
      <path d="M110 66Q400 182 690 66" fill="none" stroke="#2c1c33" strokeWidth="3" />
      {lamps.map(([x, y]) => (
        <circle key={x} cx={x} cy={y + 8} r="8" fill="#ffd772" />
      ))}
      {/* Charpai, woven on a wooden frame */}
      <path d="M448 226h206v20H448z" fill="#efe0c2" />
      {Array.from({ length: 13 }, (_, i) => (
        <path key={i} d={`M${452 + i * 15} 228l12 16M${464 + i * 15} 228l-12 16`} stroke="#b8412f" strokeWidth="2.5" />
      ))}
      <path d="M440 222h222M440 248h222" stroke="#5a3422" strokeWidth="8" strokeLinecap="round" />
      <path d="M448 212v82M654 212v82" stroke="#5a3422" strokeWidth="11" strokeLinecap="round" />
      {/* A glass of lassi */}
      <path d="M538 184h30l-4 38h-22z" fill="#d9b46a" />
      <path d="M536 180h34v9h-34z" fill="#fff8ea" />
    </>
  );
}

const frond = 'M0 0q46-34 104-6q-56-6-104 6z';

/** A meal on a banana leaf under coconut palms. */
function Ruchulu() {
  return (
    <>
      <path d="M-1200 262H0q200-22 400-6t400-8H2000v44H-1200z" fill="#69a57f" />
      {[[214, 96, 1], [640, 118, -1]].map(([x, y, flip]) => (
        <g key={x}>
          <path d={`M${x} ${y}q${14 * flip} 90 ${-6 * flip} 192h18q${14 * flip}-104 ${-2 * flip}-192z`} fill="#6b5241" />
          <g transform={`translate(${x + 6} ${y})`} fill="#1d5a43">
            {[-172, -140, -96, -52, -14, 16, 152].map((angle) => (
              <path key={angle} d={frond} transform={`rotate(${angle})`} />
            ))}
          </g>
          <circle cx={x - 5} cy={y + 12} r="9" fill="#8a5a34" />
          <circle cx={x + 16} cy={y + 13} r="9" fill="#75492a" />
        </g>
      ))}
      {/* Banana leaf */}
      <path d="M270 236q34-52 164-50 128 2 156 44-34 50-160 50-126-2-160-44z" fill="#2f7d4d" />
      <path d="M270 236q160-14 320-6" fill="none" stroke="#8cc48f" strokeWidth="4" />
      {/* Rice, gunpowder, chutney, curry and pappadam */}
      <path d="M372 236q8-46 52-46t54 46q-52 12-106 0z" fill="#fffdf6" />
      <path d="M410 200q14-10 30 0-6 12-16 12t-14-12z" fill="#d98a24" />
      <ellipse cx="334" cy="222" rx="20" ry="9" fill="#b8412f" />
      <ellipse cx="342" cy="250" rx="18" ry="8" fill="#a9c65a" />
      <ellipse cx="512" cy="252" rx="22" ry="9" fill="#e3a13a" />
      <ellipse cx="528" cy="216" rx="30" ry="13" fill="#f0c878" />
    </>
  );
}

const SCENES: Record<string, { sky: string; ground: string; Art: () => React.ReactNode }> = {
  'bangalore-bistro': { sky: '#dcebe3', ground: '#b9d3c5', Art: Bistro },
  'ludhiana-bites': { sky: '#fbe9c6', ground: '#c9a25b', Art: Bites },
  'north-indian-dhaba': { sky: '#6d4a6b', ground: '#4b3247', Art: Dhaba },
  'south-ruchulu': { sky: '#cfe8ee', ground: '#9cc9a5', Art: Ruchulu },
};

export function Scene({ slug, coverUrl }: { slug: string; coverUrl: string | null }) {
  if (coverUrl) {
    return (
      <div className="scene">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={coverUrl} alt="" />
      </div>
    );
  }
  const { sky, ground, Art } = SCENES[slug] ?? SCENES['bangalore-bistro'];
  return (
    <div className="scene" style={{ background: `linear-gradient(${sky} 88.1%, ${ground} 88.1%)` }}>
      <svg viewBox="0 0 800 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M0 282H800V320H0Z" fill={ground} />
        <Art />
      </svg>
    </div>
  );
}
