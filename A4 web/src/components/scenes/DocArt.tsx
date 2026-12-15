/**
 * Small drawings of printed A4 pages, in a 300 × 424 box (A4 ratio). Thermal prints are black on
 * white whatever the site theme, so colours here are fixed.
 */
export type DocKind = 'invoice' | 'resume' | 'stencil' | 'worksheet' | 'agreement' | 'label';

export const DOC_TITLES: Record<DocKind, string> = {
  invoice: 'GST bill',
  resume: 'Resume',
  stencil: 'Tattoo stencil',
  worksheet: 'Kids worksheet',
  agreement: 'Rent agreement',
  label: 'Shipping label',
};

export const PAGE_W = 300;
export const PAGE_H = 424;
const INK = '#151a17';
const SOFT = '#c9cfcb';

function Lines({ x, y, widths, gap = 14, h = 6, color = SOFT }: { x: number; y: number; widths: number[]; gap?: number; h?: number; color?: string }) {
  return (
    <>
      {widths.map((w, i) => (
        <rect key={i} x={x} y={y + i * gap} width={w} height={h} rx={h / 2} fill={color} />
      ))}
    </>
  );
}

function Invoice() {
  return (
    <>
      <rect x={24} y={26} width={120} height={14} rx={3} fill={INK} />
      <Lines x={24} y={48} widths={[90, 70]} gap={11} h={5} />
      <rect x={196} y={24} width={80} height={22} rx={4} fill="none" stroke={INK} strokeWidth={2} />
      <text x={236} y={39} textAnchor="middle" fontSize={10} fontWeight={800} fill={INK} fontFamily="Switzer, sans-serif">TAX INVOICE</text>
      <rect x={24} y={84} width={252} height={1.5} fill={INK} />
      <Lines x={24} y={96} widths={[110, 80, 95]} gap={11} h={5} />
      <rect x={24} y={140} width={252} height={18} fill={INK} />
      {[0, 1, 2, 3, 4].map((r) => (
        <g key={r}>
          <rect x={30} y={168 + r * 22} width={100 + ((r * 37) % 40)} height={6} rx={3} fill={SOFT} />
          <rect x={186} y={168 + r * 22} width={24} height={6} rx={3} fill={SOFT} />
          <rect x={230} y={168 + r * 22} width={40} height={6} rx={3} fill={INK} opacity={0.75} />
          <rect x={24} y={182 + r * 22} width={252} height={0.8} fill={SOFT} />
        </g>
      ))}
      <rect x={164} y={290} width={112} height={44} rx={6} fill="none" stroke={INK} strokeWidth={2} />
      <rect x={174} y={300} width={40} height={6} rx={3} fill={SOFT} />
      <rect x={174} y={316} width={92} height={9} rx={3} fill={INK} />
      <g transform="translate(24 290)">
        {Array.from({ length: 36 }, (_, i) => ((i * 7 + 3) % 5 < 3 ? <rect key={i} x={(i % 6) * 8} y={Math.floor(i / 6) * 8} width={8} height={8} fill={INK} /> : null))}
      </g>
      <Lines x={24} y={364} widths={[140, 100]} gap={11} h={5} />
      <rect x={196} y={378} width={80} height={1.5} fill={INK} />
    </>
  );
}

function Resume() {
  return (
    <>
      <circle cx={62} cy={66} r={34} fill={SOFT} />
      <circle cx={62} cy={58} r={12} fill="#fff" />
      <path d="M40 90 a22 18 0 0 1 44 0" fill="#fff" />
      <rect x={112} y={42} width={150} height={16} rx={4} fill={INK} />
      <Lines x={112} y={68} widths={[110, 130, 90]} gap={11} h={5} />
      {[0, 1, 2].map((s) => (
        <g key={s} transform={`translate(0 ${130 + s * 92})`}>
          <rect x={24} y={0} width={86} height={9} rx={3} fill={INK} />
          <rect x={24} y={16} width={252} height={1.5} fill={INK} opacity={0.4} />
          <Lines x={24} y={28} widths={[240, 210, 228, 160]} gap={12} h={5} />
        </g>
      ))}
    </>
  );
}

function Stencil() {
  return (
    <g fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      <path d="M150 110 C 110 60, 50 90, 70 150 C 85 195, 150 230, 150 260 C 150 230, 215 195, 230 150 C 250 90, 190 60, 150 110 Z" />
      <path d="M150 128 C 128 104, 96 116, 102 146 C 108 172, 140 192, 150 206" strokeWidth={2} />
      <path d="M150 260 C 148 300, 132 330, 104 352" />
      <path d="M128 312 C 104 300, 84 308, 78 330 C 100 334, 118 328, 128 312 Z" />
      <path d="M142 336 C 168 320, 196 328, 204 352 C 176 356, 156 350, 142 336 Z" />
      <path d="M60 230 L 82 222 M 240 230 L 218 222 M 150 52 L 150 76" strokeWidth={2} />
      <path d="M96 382 Q 150 396 204 382" strokeWidth={2} strokeDasharray="6 7" />
      <text x={150} y={412} textAnchor="middle" fontSize={10} fontWeight={700} stroke="none" fill={INK} fontFamily="Switzer, sans-serif">MIRRORED · 9 × 12 cm</text>
    </g>
  );
}

function Worksheet() {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  return (
    <>
      <rect x={24} y={24} width={180} height={16} rx={4} fill={INK} />
      {[0, 1, 2].map((s) => (
        <path key={s} transform={`translate(${222 + s * 20} 22)`} d="M9 0 L11.6 6 L18 6.5 L13 10.7 L14.6 17 L9 13.6 L3.4 17 L5 10.7 L0 6.5 L6.4 6 Z" fill={s < 2 ? INK : 'none'} stroke={INK} strokeWidth={1.5} />
      ))}
      {letters.map((l, i) => (
        <g key={l} transform={`translate(24 ${64 + i * 56})`}>
          <rect x={0} y={0} width={252} height={44} rx={6} fill="none" stroke={SOFT} strokeWidth={1.5} />
          <line x1={0} y1={22} x2={252} y2={22} stroke={SOFT} strokeDasharray="4 5" />
          <text x={18} y={36} fontSize={34} fontWeight={800} fill={INK} fontFamily="Switzer, sans-serif">{l}</text>
          {[0, 1, 2, 3].map((k) => (
            <text key={k} x={74 + k * 44} y={36} fontSize={34} fontWeight={500} fill="none" stroke={SOFT} strokeWidth={1.5} strokeDasharray="3 4" fontFamily="Switzer, sans-serif">{l}</text>
          ))}
        </g>
      ))}
    </>
  );
}

function Agreement() {
  return (
    <>
      <rect x={60} y={28} width={180} height={14} rx={3} fill={INK} />
      <rect x={110} y={50} width={80} height={5} rx={2.5} fill={SOFT} />
      <Lines x={24} y={78} widths={[252, 240, 252, 200, 252, 230, 120]} gap={13} h={5} />
      <rect x={24} y={182} width={70} height={8} rx={3} fill={INK} />
      <Lines x={24} y={200} widths={[252, 246, 252, 180]} gap={13} h={5} />
      <rect x={24} y={262} width={70} height={8} rx={3} fill={INK} />
      <Lines x={24} y={280} widths={[252, 222, 140]} gap={13} h={5} />
      <path d="M36 366 c 10 -18, 22 10, 32 -6 s 14 -10, 22 4 s 10 0, 16 -6" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <rect x={24} y={376} width={100} height={1.5} fill={INK} />
      <rect x={176} y={376} width={100} height={1.5} fill={INK} />
      <Lines x={24} y={386} widths={[60]} h={5} />
      <Lines x={176} y={386} widths={[60]} h={5} />
    </>
  );
}

function Label() {
  return (
    <>
      <rect x={20} y={20} width={260} height={384} rx={8} fill="none" stroke={INK} strokeWidth={2.5} />
      <rect x={20} y={20} width={260} height={44} rx={8} fill={INK} />
      <text x={150} y={49} textAnchor="middle" fontSize={16} fontWeight={800} fill="#fff" fontFamily="Switzer, sans-serif">SHIP TO</text>
      <Lines x={36} y={82} widths={[160, 200, 180, 120]} gap={14} h={7} color={INK} />
      <rect x={20} y={150} width={260} height={1.5} fill={INK} />
      <g transform="translate(40 170)">
        {Array.from({ length: 46 }, (_, i) => (
          <rect key={i} x={i * 4.6} y={0} width={(i * 13) % 3 === 0 ? 3 : 1.4} height={90} fill={INK} />
        ))}
      </g>
      <Lines x={90} y={270} widths={[120]} h={6} color={INK} />
      <rect x={20} y={292} width={260} height={1.5} fill={INK} />
      <Lines x={36} y={308} widths={[110, 90]} gap={14} h={6} />
      <g transform="translate(206 306)">
        {Array.from({ length: 49 }, (_, i) => ((i * 5 + 1) % 4 < 2 ? <rect key={i} x={(i % 7) * 9} y={Math.floor(i / 7) * 9} width={9} height={9} fill={INK} /> : null))}
      </g>
    </>
  );
}

export function DocArt({ kind }: { kind: DocKind }) {
  switch (kind) {
    case 'invoice':
      return <Invoice />;
    case 'resume':
      return <Resume />;
    case 'stencil':
      return <Stencil />;
    case 'worksheet':
      return <Worksheet />;
    case 'agreement':
      return <Agreement />;
    case 'label':
      return <Label />;
  }
}

/** A whole page: paper + drawing, as its own SVG (for cards). */
export function DocPage({ kind, className }: { kind: DocKind; className?: string }) {
  return (
    <svg viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} className={className} role="img" aria-label={DOC_TITLES[kind]}>
      <rect width={PAGE_W} height={PAGE_H} rx={6} fill="#fff" />
      <DocArt kind={kind} />
    </svg>
  );
}
