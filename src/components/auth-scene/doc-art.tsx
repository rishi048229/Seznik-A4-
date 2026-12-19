import { Circle, G, Line, Path, Rect, Svg, Text as SvgText } from 'react-native-svg';

/*
 * Small A4 documents for the sign-in scene's floating stack (bill, resume, certificate, label sheet, ID card,
 * biodata, worksheet). Thermal prints: black ink on white whatever the theme. Drawn on a 300 × 424 page.
 */

export type SceneDocKind = 'invoice' | 'resume' | 'certificate' | 'label' | 'idcard' | 'biodata' | 'worksheet';

const W = 300;
const H = 424;
const INK = '#151A17';
const SOFT = '#C9CFCB';
const GREEN = '#00B451';

/** Height ÷ width of each drawing. */
export const DOC_RATIO: Record<SceneDocKind, number> = {
  invoice: H / W,
  resume: H / W,
  certificate: H / W,
  label: H / W,
  biodata: H / W,
  worksheet: H / W,
  idcard: 190 / 300,
};

function Bars({ x, y, widths, gap = 14, h = 6, color = SOFT }: { x: number; y: number; widths: number[]; gap?: number; h?: number; color?: string }) {
  return (
    <>
      {widths.map((w, i) => (
        <Rect key={i} x={x} y={y + i * gap} width={w} height={h} rx={h / 2} fill={color} />
      ))}
    </>
  );
}

function Invoice() {
  return (
    <>
      <Rect x={24} y={28} width={110} height={12} rx={3} fill={INK} />
      <Rect x={196} y={26} width={80} height={18} rx={4} fill="none" stroke={INK} strokeWidth={2} />
      <Bars x={24} y={56} widths={[150, 120]} />
      <Rect x={24} y={104} width={252} height={14} fill={INK} />
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <G key={r}>
          <Rect x={24} y={132 + r * 24} width={130 - ((r * 23) % 40)} height={6} rx={3} fill={SOFT} />
          <Rect x={220} y={132 + r * 24} width={56} height={6} rx={3} fill={INK} opacity={0.75} />
          <Line x1={24} x2={276} y1={146 + r * 24} y2={146 + r * 24} stroke={SOFT} strokeWidth={0.8} />
        </G>
      ))}
      <Rect x={168} y={290} width={108} height={30} rx={5} fill="none" stroke={INK} strokeWidth={2} />
      <Rect x={180} y={301} width={84} height={8} rx={3} fill={INK} />
      {/* QR */}
      {[0, 1, 2, 3, 4, 5].map((r) => [0, 1, 2, 3, 4, 5].map((c) => ((r * 7 + c * 3) % 4 === 0 || (r + c) % 5 === 0 ? <Rect key={`${r}${c}`} x={24 + c * 9} y={300 + r * 9} width={9} height={9} fill={INK} /> : null)))}
      <Bars x={24} y={380} widths={[180]} />
    </>
  );
}

function Resume() {
  return (
    <>
      <Circle cx={56} cy={62} r={30} fill="#E8EDEA" />
      <Circle cx={56} cy={56} r={11} fill={SOFT} />
      <Path d="M36 84c3-12 10-17 20-17s17 5 20 17z" fill={SOFT} />
      <Rect x={100} y={42} width={140} height={14} rx={3} fill={INK} />
      <Bars x={100} y={66} widths={[110, 80]} />
      <Rect x={24} y={118} width={252} height={2} fill={GREEN} />
      {[0, 1, 2].map((s) => (
        <G key={s}>
          <Rect x={24} y={136 + s * 88} width={90} height={9} rx={3} fill={INK} />
          <Bars x={24} y={156 + s * 88} widths={[250, 230, 240, 160]} gap={14} />
        </G>
      ))}
    </>
  );
}

function Certificate() {
  return (
    <>
      <Rect x={14} y={14} width={272} height={396} rx={3} fill="none" stroke={GREEN} strokeWidth={3} />
      <Rect x={22} y={22} width={256} height={380} rx={2} fill="none" stroke={INK} strokeWidth={1} />
      <SvgText x={150} y={80} textAnchor="middle" fontSize={22} fontWeight="800" fill={INK} letterSpacing={3}>
        CERTIFICATE
      </SvgText>
      <Rect x={110} y={96} width={80} height={1.5} fill={GREEN} />
      <Rect x={60} y={170} width={180} height={12} rx={3} fill={INK} />
      <Bars x={50} y={210} widths={[200, 176, 190, 120]} gap={14} h={5} />
      <G transform="translate(150 330)">
        <Path d="M-16 8L-24 44L-8 36L0 50L8 36L24 44L16 8Z" fill="#7AD7A4" />
        <Circle r={26} fill={GREEN} />
        <Path d="M-8 0l6 6 11-12" fill="none" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
      </G>
      <Rect x={44} y={368} width={64} height={1.2} fill={INK} />
      <Rect x={192} y={368} width={64} height={1.2} fill={INK} />
    </>
  );
}

function Labels() {
  return (
    <>
      {[0, 1, 2, 3, 4].map((r) =>
        [0, 1].map((c) => (
          <G key={`${r}${c}`}>
            <Rect x={20 + c * 134} y={20 + r * 78} width={126} height={70} rx={8} fill="none" stroke={INK} strokeWidth={1.5} />
            <Rect x={30 + c * 134} y={32 + r * 78} width={70} height={7} rx={3} fill={INK} />
            <Bars x={30 + c * 134} y={46 + r * 78} widths={[90, 60]} gap={11} h={5} />
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((b) => (
              <Rect key={b} x={30 + c * 134 + b * 4.4} y={72 + r * 78} width={b % 3 === 0 ? 2.6 : 1.4} height={10} fill={INK} />
            ))}
          </G>
        )),
      )}
    </>
  );
}

function Biodata() {
  return (
    <>
      <SvgText x={150} y={40} textAnchor="middle" fontSize={15} fontWeight="800" fill={INK} letterSpacing={2}>
        BIODATA
      </SvgText>
      <Rect x={24} y={52} width={252} height={2} fill={GREEN} />
      <Rect x={196} y={68} width={80} height={96} rx={4} fill="#E8EDEA" stroke={INK} strokeWidth={1.5} />
      <Circle cx={236} cy={104} r={17} fill={SOFT} />
      <Rect x={24} y={70} width={90} height={9} rx={3} fill={INK} />
      <Bars x={24} y={90} widths={[130, 110, 120, 96, 124]} gap={15} h={5} />
      {[0, 1, 2, 3, 4, 5, 6].map((r) => (
        <G key={r}>
          <Rect x={24} y={188 + r * 28} width={66} height={6} rx={3} fill={INK} opacity={0.8} />
          <Rect x={108} y={188 + r * 28} width={120 + ((r * 29) % 40)} height={6} rx={3} fill={SOFT} />
        </G>
      ))}
    </>
  );
}

function Worksheet() {
  return (
    <>
      <Rect x={24} y={26} width={120} height={12} rx={3} fill={INK} />
      {['A', 'B', 'C', 'D', 'E'].map((l, r) => (
        <G key={l}>
          <SvgText x={30} y={86 + r * 64} fontSize={26} fontWeight="800" fill={INK}>
            {l}
          </SvgText>
          {[0, 1, 2, 3, 4].map((c) => (
            <SvgText key={c} x={74 + c * 42} y={86 + r * 64} fontSize={26} fontWeight="800" fill="none" stroke={SOFT} strokeWidth={1.2} strokeDasharray="3 3">
              {l}
            </SvgText>
          ))}
          <Line x1={24} x2={276} y1={96 + r * 64} y2={96 + r * 64} stroke={SOFT} strokeWidth={1} />
        </G>
      ))}
    </>
  );
}

function IdCard() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 300 190">
      <Rect width={300} height={190} rx={14} fill="#fff" />
      <Path d="M0 14a14 14 0 0 1 14-14h272a14 14 0 0 1 14 14v36H0z" fill={GREEN} />
      <Rect x={16} y={16} width={96} height={9} rx={4.5} fill="#fff" />
      <Rect x={18} y={66} width={74} height={92} rx={8} fill="#E8EDEA" />
      <Circle cx={55} cy={96} r={17} fill={SOFT} />
      <Path d="M26 156c2-20 14-30 29-30s27 10 29 30z" fill={SOFT} />
      <Rect x={108} y={68} width={150} height={11} rx={3} fill={INK} />
      <Bars x={108} y={92} widths={[104, 126, 86]} gap={14} h={5} />
      {Array.from({ length: 30 }, (_, i) => (
        <Rect key={i} x={108 + i * 5.2} y={140} width={(i * 7) % 3 === 0 ? 3.4 : 1.8} height={20} fill={INK} />
      ))}
    </Svg>
  );
}

export function SceneDoc({ kind }: { kind: SceneDocKind }) {
  if (kind === 'idcard') return <IdCard />;
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
      <Rect width={W} height={H} rx={6} fill="#fff" />
      {kind === 'invoice' ? <Invoice /> : null}
      {kind === 'resume' ? <Resume /> : null}
      {kind === 'certificate' ? <Certificate /> : null}
      {kind === 'label' ? <Labels /> : null}
      {kind === 'biodata' ? <Biodata /> : null}
      {kind === 'worksheet' ? <Worksheet /> : null}
    </Svg>
  );
}
