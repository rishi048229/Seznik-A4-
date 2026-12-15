import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

import type { StoreArtKind } from '@/constants/store';
import { Brand } from '@/constants/theme';

/**
 * Drawn product pictures for "Shop from us" (no photos needed, no network).
 * Swap for real product photos later by rendering an <Image> where this is used.
 */

const INK = '#2B3330';
const LINE = '#C9D3CE';
const SHADE = '#E9EEEB';
const BODY = '#F7FAF8';

function Shadow({ cx = 60, cy = 104, rx = 38 }: { cx?: number; cy?: number; rx?: number }) {
  return <Ellipse cx={cx} cy={cy} rx={rx} ry={5} fill="rgba(0,92,42,0.12)" />;
}

function TextLines({ x, y, w, rows, gap = 6, dark }: { x: number; y: number; w: number; rows: number; gap?: number; dark?: boolean }) {
  const widths = [1, 0.8, 0.92, 0.66, 0.86, 0.74, 0.9];
  return (
    <G>
      {Array.from({ length: rows }, (_, i) => (
        <Rect key={i} x={x} y={y + i * gap} width={w * widths[i % widths.length]} height={2.4} rx={1.2} fill={dark && i === 0 ? INK : LINE} />
      ))}
    </G>
  );
}

function Sheets() {
  return (
    <G>
      <Shadow />
      <Rect x={30} y={24} width={56} height={76} rx={3} fill="#FFFFFF" stroke={LINE} strokeWidth={1.2} transform="rotate(-8 58 62)" />
      <Rect x={33} y={22} width={56} height={76} rx={3} fill="#FFFFFF" stroke={LINE} strokeWidth={1.2} transform="rotate(4 61 60)" />
      <Rect x={32} y={20} width={56} height={78} rx={3} fill="#FFFFFF" stroke="#B5C2BB" strokeWidth={1.4} />
      <TextLines x={39} y={30} w={40} rows={7} gap={7} dark />
      <Rect x={39} y={82} width={22} height={10} rx={5} fill={Brand.green} />
      <SvgText x={50} y={89.5} fontSize={7} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
        A4
      </SvgText>
    </G>
  );
}

function SheetsBox() {
  return (
    <G>
      <Shadow rx={42} />
      {/* Ream: paper edges on the side, green wrapper band. */}
      <Path d="M22 46 L60 32 L100 44 L62 58 Z" fill="#FFFFFF" stroke="#B5C2BB" strokeWidth={1.2} />
      <Path d="M22 46 L62 58 L62 98 L22 86 Z" fill={BODY} stroke="#B5C2BB" strokeWidth={1.2} />
      <Path d="M62 58 L100 44 L100 84 L62 98 Z" fill={SHADE} stroke="#B5C2BB" strokeWidth={1.2} />
      {Array.from({ length: 8 }, (_, i) => (
        <Line key={i} x1={64} y1={62 + i * 4.4} x2={98} y2={49 + i * 4.4} stroke="#D3DDD8" strokeWidth={0.8} />
      ))}
      <Path d="M22 60 L62 72 L62 86 L22 74 Z" fill={Brand.green} />
      <Path d="M62 72 L100 58 L100 72 L62 86 Z" fill={Brand.greenInk} />
      <SvgText x={42} y={77} fontSize={9} fontWeight="bold" fill="#FFFFFF" textAnchor="middle">
        A4
      </SvgText>
    </G>
  );
}

function Stencil() {
  return (
    <G>
      <Shadow />
      <Rect x={34} y={22} width={54} height={76} rx={3} fill="#5B4FC8" transform="rotate(6 61 60)" />
      <Rect x={30} y={20} width={54} height={78} rx={3} fill="#FFFFFF" stroke="#B5C2BB" strokeWidth={1.4} />
      {/* A rose in stencil-purple line art. */}
      <G stroke="#4B3FB8" strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M57 40 c-6 0 -10 5 -9 10 c1 6 8 8 12 5 c4 -3 3 -9 -2 -10 c-4 -1 -6 3 -4 5" />
        <Path d="M48 50 c-5 3 -6 10 -1 14 c5 4 14 3 18 -2 c3 -4 2 -10 -2 -12" />
        <Path d="M57 64 L57 86" />
        <Path d="M57 74 c-6 -2 -10 0 -12 4 c5 1 9 0 12 -4 z" />
        <Path d="M57 79 c6 -2 10 0 12 4 c-5 1 -9 0 -12 -4 z" />
      </G>
      {/* Peeled corner. */}
      <Path d="M84 78 L84 98 L66 98 Z" fill="#8A80E0" />
      <Path d="M84 78 L66 98 L70 82 Z" fill="#FFFFFF" stroke="#B5C2BB" strokeWidth={1} />
    </G>
  );
}

function LabelSheet() {
  return (
    <G>
      <Shadow />
      <Rect x={30} y={18} width={58} height={82} rx={3} fill="#FFFFFF" stroke="#B5C2BB" strokeWidth={1.4} />
      {Array.from({ length: 10 }, (_, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        if (i === 3) return null;
        return <Rect key={i} x={35 + col * 25.5} y={23 + row * 15} width={22.5} height={12} rx={3} fill={BODY} stroke={LINE} strokeWidth={1} />;
      })}
      {/* One label peeling off. */}
      <G transform="rotate(-18 78 40)">
        <Rect x={64} y={30} width={24} height={13} rx={3} fill="#FFFFFF" stroke={Brand.greenInk} strokeWidth={1.2} />
        <Rect x={68} y={34} width={14} height={2.2} rx={1} fill={INK} />
        <Rect x={68} y={38} width={10} height={2} rx={1} fill={LINE} />
      </G>
    </G>
  );
}

function Roll({ x = 60, y = 62, r = 22, depth = 30, tail = true }: { x?: number; y?: number; r?: number; depth?: number; tail?: boolean }) {
  return (
    <G>
      {tail ? (
        <G>
          <Path d={`M${x - r * 0.2} ${y + r} L${x - r * 0.2} ${y + r + 16} L${x + depth + 8} ${y + r + 16} L${x + depth + 8} ${y + r}`} fill="#FFFFFF" stroke={LINE} strokeWidth={1} />
          <TextLines x={x} y={y + r + 4} w={depth} rows={2} gap={5} />
        </G>
      ) : null}
      <Rect x={x} y={y - r} width={depth} height={r * 2} fill={BODY} stroke="#B5C2BB" strokeWidth={1.2} />
      <Ellipse cx={x + depth} cy={y} rx={r * 0.42} ry={r} fill={SHADE} stroke="#B5C2BB" strokeWidth={1.2} />
      <Ellipse cx={x} cy={y} rx={r * 0.42} ry={r} fill="#FFFFFF" stroke="#B5C2BB" strokeWidth={1.2} />
      <Ellipse cx={x} cy={y} rx={r * 0.22} ry={r * 0.5} fill="none" stroke={LINE} strokeWidth={1} />
      <Ellipse cx={x} cy={y} rx={r * 0.13} ry={r * 0.3} fill={Brand.green} />
    </G>
  );
}

function RollSingle() {
  return (
    <G>
      <Shadow rx={34} />
      <Roll x={40} y={56} r={26} depth={34} />
    </G>
  );
}

function RollPack() {
  return (
    <G>
      <Shadow rx={44} />
      <Roll x={22} y={76} r={18} depth={22} tail={false} />
      <Roll x={62} y={76} r={18} depth={22} tail={false} />
      <Roll x={42} y={44} r={18} depth={22} tail={false} />
      <Rect x={14} y={60} width={88} height={8} rx={2} fill={Brand.green} opacity={0.85} />
    </G>
  );
}

function LabelRoll() {
  return (
    <G>
      <Shadow rx={40} />
      <Path d="M44 84 L44 100 L104 100 L104 84" fill="#FFFFFF" stroke={LINE} strokeWidth={1} />
      {[0, 1, 2].map((i) => (
        <G key={i}>
          <Rect x={48 + i * 19} y={86} width={16} height={12} rx={2} fill={BODY} stroke={Brand.greenInk} strokeWidth={0.9} />
          {Array.from({ length: 6 }, (_, b) => (
            <Rect key={b} x={51 + i * 19 + b * 1.9} y={89} width={b % 2 ? 0.8 : 1.3} height={6} fill={INK} />
          ))}
        </G>
      ))}
      <Rect x={30} y={34} width={28} height={50} fill={BODY} stroke="#B5C2BB" strokeWidth={1.2} />
      <Ellipse cx={58} cy={59} rx={10} ry={25} fill={SHADE} stroke="#B5C2BB" strokeWidth={1.2} />
      <Ellipse cx={30} cy={59} rx={10} ry={25} fill="#FFFFFF" stroke="#B5C2BB" strokeWidth={1.2} />
      <Ellipse cx={30} cy={59} rx={4} ry={10} fill={Brand.green} />
    </G>
  );
}

function PrinterA4() {
  return (
    <G>
      <Defs>
        <LinearGradient id="a4body" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#E3EAE6" />
        </LinearGradient>
      </Defs>
      <Shadow rx={48} />
      {/* A4 sheet coming out of the top slot. */}
      <Rect x={26} y={14} width={68} height={58} rx={2} fill="#FFFFFF" stroke={LINE} strokeWidth={1.2} />
      <TextLines x={33} y={22} w={50} rows={6} gap={7} dark />
      {/* Long slim body. */}
      <Rect x={12} y={62} width={96} height={30} rx={10} fill="url(#a4body)" stroke="#AFBDB6" strokeWidth={1.4} />
      <Rect x={20} y={64} width={80} height={4} rx={2} fill={INK} />
      <Rect x={12} y={80} width={96} height={5} fill={Brand.green} opacity={0.9} />
      <Circle cx={96} cy={74} r={2.6} fill={Brand.green} />
      <Circle cx={88} cy={74} r={2.2} fill="#C8D2CD" />
    </G>
  );
}

function PrinterReceipt() {
  return (
    <G>
      <Shadow rx={34} />
      <Path d="M44 18 L76 18 L76 52 L44 52 Z" fill="#FFFFFF" stroke={LINE} strokeWidth={1.2} />
      <TextLines x={48} y={24} w={24} rows={4} gap={5.5} dark />
      <Path d="M44 18 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3 l4 3" fill="none" stroke={LINE} strokeWidth={1} />
      <Rect x={32} y={46} width={56} height={54} rx={12} fill="#33403A" />
      <Rect x={38} y={48} width={44} height={4} rx={2} fill="#1C2420" />
      <Rect x={40} y={62} width={40} height={20} rx={5} fill="#46554E" />
      <Circle cx={46} cy={90} r={3} fill={Brand.green} />
      <Rect x={54} y={88} width={20} height={4} rx={2} fill="#5C6B64" />
    </G>
  );
}

function PrinterLabel() {
  return (
    <G>
      <Shadow rx={44} />
      <Rect x={36} y={12} width={48} height={52} rx={3} fill="#FFFFFF" stroke={LINE} strokeWidth={1.2} />
      <Rect x={41} y={17} width={26} height={3} rx={1.5} fill={INK} />
      <Rect x={41} y={23} width={18} height={2.4} rx={1.2} fill={LINE} />
      {Array.from({ length: 14 }, (_, b) => (
        <Rect key={b} x={42 + b * 2.6} y={32} width={b % 3 ? 1.1 : 1.8} height={14} fill={INK} />
      ))}
      <Rect x={41} y={50} width={30} height={2.4} rx={1.2} fill={LINE} />
      <Path d="M18 58 Q18 52 24 52 L96 52 Q102 52 102 58 L102 96 L18 96 Z" fill="#F2F5F3" stroke="#AFBDB6" strokeWidth={1.4} />
      <Rect x={30} y={56} width={60} height={4} rx={2} fill={INK} />
      <Rect x={18} y={84} width={84} height={12} fill={Brand.green} opacity={0.9} />
      <Circle cx={90} cy={72} r={3} fill={Brand.green} />
    </G>
  );
}

function Case() {
  return (
    <G>
      <Shadow rx={44} />
      <Path d="M48 34 Q48 24 60 24 Q72 24 72 34" fill="none" stroke="#33403A" strokeWidth={4} strokeLinecap="round" />
      <Rect x={16} y={34} width={88} height={64} rx={16} fill="#33403A" />
      <Rect x={16} y={60} width={88} height={6} fill="#26302C" />
      <Path d="M16 63 L104 63" stroke={Brand.green} strokeWidth={1.4} strokeDasharray="3 3" />
      <Rect x={90} y={58} width={10} height={10} rx={3} fill={Brand.green} />
      <Rect x={30} y={44} width={34} height={4} rx={2} fill="#4A5852" />
    </G>
  );
}

function Cable() {
  return (
    <G>
      <Shadow rx={42} />
      {/* Wall adapter. */}
      <Rect x={14} y={42} width={36} height={44} rx={8} fill="#FFFFFF" stroke="#AFBDB6" strokeWidth={1.4} />
      <Rect x={22} y={32} width={4} height={12} rx={1} fill="#8C9993" />
      <Rect x={38} y={32} width={4} height={12} rx={1} fill="#8C9993" />
      <Rect x={26} y={66} width={12} height={5} rx={2.5} fill={INK} />
      {/* Coiled cable. */}
      <G fill="none" stroke="#33403A" strokeWidth={3.2} strokeLinecap="round">
        <Ellipse cx={80} cy={66} rx={20} ry={16} />
        <Ellipse cx={80} cy={66} rx={14} ry={11} />
        <Path d="M60 66 Q52 92 34 90" />
      </G>
      <Rect x={94} y={30} width={8} height={16} rx={3} fill={Brand.green} transform="rotate(20 98 38)" />
      <Path d="M96 46 Q100 52 98 56" fill="none" stroke="#33403A" strokeWidth={3.2} strokeLinecap="round" />
    </G>
  );
}

const ART: Record<StoreArtKind, () => React.JSX.Element> = {
  sheets: Sheets,
  'sheets-box': SheetsBox,
  stencil: Stencil,
  'label-sheet': LabelSheet,
  roll: RollSingle,
  'roll-pack': RollPack,
  'label-roll': LabelRoll,
  'printer-a4': PrinterA4,
  'printer-receipt': PrinterReceipt,
  'printer-label': PrinterLabel,
  case: Case,
  cable: Cable,
};

export function StoreArt({ kind, size = 120 }: { kind: StoreArtKind; size?: number }) {
  const Art = ART[kind];
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={60} cy={60} r={54} fill={Brand.mint} />
      <Art />
    </Svg>
  );
}
