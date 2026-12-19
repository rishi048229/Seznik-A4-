/**
 * The documents floating behind the sign-in sheet. Five come from the site's DocArt set (bill, resume,
 * label sheet, agreement, worksheet) and three more are drawn here (certificate, ID card, biodata) in the
 * same ink-on-white style. Thermal prints are black on white whatever the theme.
 */
import { DocPage, PAGE_H, PAGE_W, type DocKind } from '~/components/scenes/DocArt';

const INK = '#151a17';
const SOFT = '#c9cfcb';
const GREEN = '#00b451';

export type SceneDocKind = DocKind | 'certificate' | 'idcard' | 'biodata';

/** Height ÷ width of each drawing, so the layout can size cards correctly. */
export const DOC_RATIO: Record<SceneDocKind, number> = {
  invoice: PAGE_H / PAGE_W,
  resume: PAGE_H / PAGE_W,
  stencil: PAGE_H / PAGE_W,
  worksheet: PAGE_H / PAGE_W,
  agreement: PAGE_H / PAGE_W,
  label: PAGE_H / PAGE_W,
  certificate: PAGE_H / PAGE_W,
  biodata: PAGE_H / PAGE_W,
  idcard: 190 / 300,
};

function Bars({ x, y, widths, gap = 12, h = 5, color = SOFT }: { x: number; y: number; widths: number[]; gap?: number; h?: number; color?: string }) {
  return (
    <>
      {widths.map((w, i) => (
        <rect key={i} x={x} y={y + i * gap} width={w} height={h} rx={h / 2} fill={color} />
      ))}
    </>
  );
}

function Certificate() {
  return (
    <svg viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} role="img" aria-label="Certificate">
      <rect width={PAGE_W} height={PAGE_H} rx={6} fill="#fff" />
      <rect x={14} y={14} width={272} height={396} rx={3} fill="none" stroke={GREEN} strokeWidth={3} />
      <rect x={22} y={22} width={256} height={380} rx={2} fill="none" stroke={INK} strokeWidth={1} />
      <text x={150} y={78} textAnchor="middle" fontSize={22} fontWeight={800} fill={INK} fontFamily="Switzer, sans-serif" letterSpacing={3}>
        CERTIFICATE
      </text>
      <text x={150} y={98} textAnchor="middle" fontSize={9} fontWeight={600} fill="#6b736f" fontFamily="Switzer, sans-serif" letterSpacing={4}>
        OF ACHIEVEMENT
      </text>
      <rect x={110} y={112} width={80} height={1.5} fill={GREEN} />
      <Bars x={96} y={146} widths={[108]} h={5} />
      <rect x={60} y={176} width={180} height={12} rx={3} fill={INK} />
      <rect x={58} y={194} width={184} height={1} fill={INK} />
      <Bars x={50} y={220} widths={[200, 176, 190, 120]} gap={14} h={5} />
      <g transform="translate(150 336)">
        <path d="M-16 8L-24 44L-8 36L0 50L8 36L24 44L16 8Z" fill="#7ad7a4" />
        <circle r={26} fill={GREEN} />
        <circle r={20} fill="none" stroke="#fff" strokeWidth={1.5} />
        <path d="M-8 0l6 6 11-12" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <rect x={44} y={366} width={64} height={1.2} fill={INK} />
      <rect x={192} y={366} width={64} height={1.2} fill={INK} />
      <Bars x={50} y={374} widths={[40]} h={4} />
      <Bars x={198} y={374} widths={[40]} h={4} />
    </svg>
  );
}

function IdCard() {
  return (
    <svg viewBox="0 0 300 190" role="img" aria-label="ID card">
      <rect width={300} height={190} rx={14} fill="#fff" />
      <path d="M0 14a14 14 0 0 1 14-14h272a14 14 0 0 1 14 14v36H0z" fill={GREEN} />
      <rect x={16} y={16} width={96} height={9} rx={4.5} fill="#fff" />
      <rect x={16} y={32} width={60} height={5} rx={2.5} fill="#bfeed3" />
      <rect x={228} y={14} width={56} height={22} rx={5} fill="none" stroke="#fff" strokeWidth={1.6} />
      <rect x={18} y={66} width={74} height={92} rx={8} fill="#e8edea" />
      <circle cx={55} cy={96} r={17} fill={SOFT} />
      <path d="M26 156c2-20 14-30 29-30s27 10 29 30z" fill={SOFT} />
      <rect x={108} y={68} width={150} height={11} rx={3} fill={INK} />
      <Bars x={108} y={92} widths={[104, 126, 86]} gap={14} h={5} />
      <g transform="translate(108 140)">
        {Array.from({ length: 30 }, (_, i) => (
          <rect key={i} x={i * 5.2} y={0} width={(i * 7) % 3 === 0 ? 3.4 : 1.8} height={20} fill={INK} />
        ))}
      </g>
    </svg>
  );
}

function Biodata() {
  return (
    <svg viewBox={`0 0 ${PAGE_W} ${PAGE_H}`} role="img" aria-label="Biodata">
      <rect width={PAGE_W} height={PAGE_H} rx={6} fill="#fff" />
      <text x={150} y={38} textAnchor="middle" fontSize={15} fontWeight={800} fill={INK} fontFamily="Switzer, sans-serif" letterSpacing={2}>
        BIODATA
      </text>
      <rect x={24} y={50} width={252} height={2} fill={GREEN} />
      <rect x={196} y={66} width={80} height={96} rx={4} fill="#e8edea" stroke={INK} strokeWidth={1.5} />
      <circle cx={236} cy={102} r={17} fill={SOFT} />
      <path d="M208 160c2-20 12-30 28-30s26 10 28 30z" fill={SOFT} />
      <rect x={24} y={68} width={90} height={9} rx={3} fill={INK} />
      <Bars x={24} y={88} widths={[130, 110, 120, 96, 124]} gap={15} h={5} />
      {[0, 1, 2, 3, 4, 5, 6].map((r) => (
        <g key={r}>
          <rect x={24} y={186 + r * 28} width={66} height={6} rx={3} fill={INK} opacity={0.8} />
          <rect x={108} y={186 + r * 28} width={120 + ((r * 29) % 40)} height={6} rx={3} fill={SOFT} />
          <rect x={24} y={198 + r * 28} width={252} height={0.8} fill={SOFT} />
        </g>
      ))}
    </svg>
  );
}

export function SceneDoc({ kind }: { kind: SceneDocKind }) {
  switch (kind) {
    case 'certificate':
      return <Certificate />;
    case 'idcard':
      return <IdCard />;
    case 'biodata':
      return <Biodata />;
    default:
      return <DocPage kind={kind} />;
  }
}
