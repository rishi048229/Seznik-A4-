/** V15: flat, geometric illustrated people (no photos). One per persona, drawn in SVG. */
export type FigureId = 'kids' | 'students' | 'teachers' | 'advocates' | 'government' | 'police' | 'shops' | 'tattoo' | 'home';

const SKIN: Record<FigureId, string> = {
  kids: '#c98a5b',
  students: '#8d5a3b',
  teachers: '#b77a4f',
  advocates: '#a46a43',
  government: '#7a4b2f',
  police: '#b98257',
  shops: '#9b6440',
  tattoo: '#c48e66',
  home: '#a8714a',
};

export function Figure({ id, className = '' }: { id: FigureId; className?: string }) {
  const skin = SKIN[id];
  return (
    <svg className={`v15-fig ${className}`} viewBox="0 0 200 220" aria-hidden>
      {/* backdrop props */}
      {id === 'teachers' ? (
        <g>
          <rect x="18" y="26" width="164" height="92" rx="6" fill="#26443a" />
          <rect x="18" y="26" width="164" height="92" rx="6" fill="none" stroke="#a5784c" strokeWidth="6" />
          <path d="M38 56h30M38 72h50M38 88h22" stroke="#e9f2ea" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
          <text x="120" y="80" fill="#e9f2ea" fontSize="26" fontFamily="Georgia, serif" fontStyle="italic" opacity="0.85">
            a+b
          </text>
        </g>
      ) : null}
      {id === 'government' ? (
        <g fill="#fffaf0" opacity="0.9">
          <path d="M26 64 L100 22 L174 64 Z" />
          <rect x="30" y="66" width="140" height="8" />
          {[40, 70, 100, 130, 158].map((x) => (
            <rect key={x} x={x - 4} y="76" width="10" height="56" />
          ))}
          <circle cx="100" cy="48" r="7" fill="#2d6a5a" />
        </g>
      ) : null}
      {id === 'advocates' ? (
        <g stroke="#fffaf0" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M100 24 V62 M66 36 H134" />
          <path d="M66 36 L52 66 H80 Z M134 36 L120 66 H148 Z" fill="#fffaf0" fillOpacity="0.25" />
        </g>
      ) : null}
      {id === 'police' ? (
        <g fill="#fffaf0" opacity="0.85">
          <path d="M100 26 l7 14 15 2 -11 10 3 15 -14 -7 -14 7 3 -15 -11 -10 15 -2z" />
        </g>
      ) : null}
      {id === 'kids' ? (
        <g>
          <circle cx="40" cy="44" r="14" fill="#fffaf0" opacity="0.9" />
          <path d="M150 30 l6 12 13 2 -9 9 2 13 -12 -6 -12 6 2 -13 -9 -9 13 -2z" fill="#fffaf0" opacity="0.9" />
          <path d="M150 96 c10 -14 26 -14 30 0" stroke="#fffaf0" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.8" />
        </g>
      ) : null}
      {id === 'students' ? (
        <g fill="#fffaf0" opacity="0.9">
          <rect x="132" y="40" width="40" height="52" rx="3" />
          <rect x="138" y="48" width="28" height="4" fill="#5b9cf0" />
          <rect x="138" y="58" width="22" height="4" fill="#5b9cf0" />
          <rect x="30" y="56" width="34" height="44" rx="3" transform="rotate(-10 47 78)" />
        </g>
      ) : null}
      {id === 'tattoo' ? (
        <g stroke="#fffaf0" strokeWidth="3" fill="none" opacity="0.85">
          <circle cx="44" cy="52" r="20" />
          <circle cx="44" cy="52" r="10" />
          <path d="M150 34 q14 20 0 40 q-14 -20 0 -40z" />
        </g>
      ) : null}
      {id === 'shops' ? (
        <g>
          <path d="M20 40 h160 l-10 24 h-140z" fill="#fffaf0" opacity="0.9" />
          {[30, 62, 94, 126, 158].map((x, i) => (
            <path key={x} d={`M${x} 40 h16 l-4 24 h-14z`} fill={i % 2 ? '#d9772b' : '#fffaf0'} />
          ))}
        </g>
      ) : null}
      {id === 'home' ? (
        <g fill="#fffaf0" opacity="0.9">
          <path d="M40 80 L70 52 L100 80 V112 H40Z" />
          <rect x="62" y="90" width="16" height="22" fill="#c25b8a" />
        </g>
      ) : null}

      {/* body */}
      {id === 'advocates' ? (
        <path d="M44 220 L58 150 Q100 128 142 150 L156 220 Z" fill="#1b1b22" />
      ) : id === 'police' ? (
        <path d="M46 220 L54 156 Q100 132 146 156 L154 220 Z" fill="#b59a62" />
      ) : id === 'government' ? (
        <path d="M46 220 L54 156 Q100 134 146 156 L154 220 Z" fill="#f2ead8" />
      ) : id === 'teachers' ? (
        <path d="M46 220 L54 156 Q100 134 146 156 L154 220 Z" fill="#e4572e" />
      ) : id === 'kids' ? (
        <path d="M58 220 L62 168 Q100 150 138 168 L142 220 Z" fill="#2f6bff" />
      ) : id === 'students' ? (
        <path d="M50 220 L56 158 Q100 138 144 158 L150 220 Z" fill="#1f2a44" />
      ) : id === 'shops' ? (
        <path d="M48 220 L56 158 Q100 138 144 158 L152 220 Z" fill="#2c7a4b" />
      ) : id === 'tattoo' ? (
        <path d="M48 220 L56 158 Q100 138 144 158 L152 220 Z" fill="#151515" />
      ) : (
        <path d="M48 220 L56 158 Q100 138 144 158 L152 220 Z" fill="#6b4ea0" />
      )}

      {/* details on the body */}
      {id === 'advocates' ? (
        <g>
          <path d="M88 146 L100 160 L112 146 L108 142 L100 150 L92 142Z" fill="#fff" />
          <rect x="94" y="158" width="5" height="16" fill="#fff" />
          <rect x="101" y="158" width="5" height="16" fill="#fff" />
        </g>
      ) : null}
      {id === 'police' ? (
        <g>
          <path d="M100 150 V220" stroke="#8c7444" strokeWidth="2" />
          <circle cx="124" cy="176" r="7" fill="#e8c24a" />
          <rect x="66" y="168" width="20" height="5" rx="2" fill="#22407a" />
        </g>
      ) : null}
      {id === 'government' ? <path d="M86 146 L100 166 L114 146" stroke="#2d6a5a" strokeWidth="5" fill="none" /> : null}
      {id === 'kids' ? (
        <g>
          <path d="M70 170 L76 220 M130 170 L124 220" stroke="#f6c445" strokeWidth="7" />
          <rect x="140" y="120" width="8" height="64" rx="2" fill="#f6c445" transform="rotate(28 144 152)" />
          <path d="M156 178 l6 9 -10 0z" fill="#3a2a1a" transform="rotate(28 144 152)" />
        </g>
      ) : null}
      {id === 'students' ? <rect x="112" y="170" width="34" height="42" rx="3" fill="#fffaf0" transform="rotate(-8 129 191)" /> : null}
      {id === 'tattoo' ? <path d="M64 176 q10 -10 20 0 q-10 10 -20 0z M118 168 l8 14 -16 0z" fill="#d9d1c3" /> : null}
      {id === 'teachers' ? <path d="M140 120 L178 92" stroke="#a5784c" strokeWidth="4" strokeLinecap="round" /> : null}

      {/* neck + head */}
      <rect x="90" y="122" width="20" height="24" rx="6" fill={skin} />
      <circle cx="100" cy="104" r="30" fill={skin} />

      {/* hair / hats */}
      {id === 'police' ? (
        <g>
          <path d="M66 92 Q100 56 134 92 Z" fill="#22407a" />
          <rect x="64" y="88" width="72" height="9" rx="4" fill="#15284f" />
          <path d="M70 97 Q100 108 130 97 L132 100 Q100 114 68 100Z" fill="#0d1a35" />
          <circle cx="100" cy="78" r="5" fill="#e8c24a" />
        </g>
      ) : id === 'students' ? (
        <g>
          <path d="M70 96 Q72 70 100 70 Q128 70 130 96 Q118 82 100 82 Q82 82 70 96Z" fill="#1a120c" />
          <path d="M60 70 L100 54 L140 70 L100 86Z" fill="#1f2a44" />
          <path d="M132 72 V92" stroke="#f6c445" strokeWidth="3" />
          <circle cx="132" cy="94" r="4" fill="#f6c445" />
        </g>
      ) : id === 'teachers' ? (
        <g fill="#2a1a10">
          <path d="M70 102 Q68 72 100 72 Q132 72 130 102 Q122 84 100 84 Q78 84 70 102Z" />
          <circle cx="100" cy="68" r="12" />
          <rect x="80" y="100" width="16" height="10" rx="5" fill="none" stroke="#2a1a10" strokeWidth="2.5" />
          <rect x="104" y="100" width="16" height="10" rx="5" fill="none" stroke="#2a1a10" strokeWidth="2.5" />
        </g>
      ) : id === 'kids' ? (
        <g fill="#1a120c">
          <path d="M70 100 Q66 70 100 70 Q134 70 130 100 Q124 84 100 84 Q76 84 70 100Z" />
          <circle cx="70" cy="96" r="9" />
          <circle cx="130" cy="96" r="9" />
          <circle cx="70" cy="96" r="4" fill="#e4572e" />
          <circle cx="130" cy="96" r="4" fill="#e4572e" />
        </g>
      ) : id === 'advocates' ? (
        <path d="M70 102 Q66 72 100 72 Q134 72 130 102 Q126 80 104 82 Q86 82 70 102Z" fill="#d9d4cc" />
      ) : id === 'government' ? (
        <g>
          <path d="M70 100 Q70 74 100 74 Q130 74 130 100 Q120 86 100 86 Q80 86 70 100Z" fill="#1a120c" />
          <rect x="82" y="102" width="14" height="9" rx="2" fill="none" stroke="#1a120c" strokeWidth="2.5" />
          <rect x="104" y="102" width="14" height="9" rx="2" fill="none" stroke="#1a120c" strokeWidth="2.5" />
          <path d="M88 122 Q100 128 112 122" stroke="#1a120c" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      ) : id === 'tattoo' ? (
        <g>
          <path d="M68 104 Q64 68 100 68 Q136 68 132 104 Q124 80 100 80 Q76 80 68 104Z" fill="#151515" />
          <path d="M66 82 L100 70 L134 82" stroke="#e4572e" strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <path d="M68 108 Q60 70 100 70 Q140 70 132 108 Q126 84 100 84 Q74 84 68 108Z" fill="#1a120c" />
      )}

      {/* face */}
      <circle cx="89" cy="108" r="2.6" fill="#1a120c" />
      <circle cx="111" cy="108" r="2.6" fill="#1a120c" />
      {id !== 'government' ? <path d="M92 120 Q100 126 108 120" stroke="#1a120c" strokeWidth="2.4" fill="none" strokeLinecap="round" /> : null}
    </svg>
  );
}
