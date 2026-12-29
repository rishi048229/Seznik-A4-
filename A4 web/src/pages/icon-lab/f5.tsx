/** 5 Soft blocks: thick rounded pieces with a lit top face and a solid edge below, like keys you can press. */
import type { ReactNode } from 'react';

import { bust, C, Clip, CLOUD, F, G, L, M, page, R, RECEIPT, RUNE, RUPEE, TEE, V, type Family } from './kit';

const H = [3, 2, 1];
/** A thick piece: its edge colour stacked below, then the face, then a soft light from above. */
const X = ({ d, c }: { d: string; c: string }) => (<>{H.map((h) => <g key={h} transform={`translate(0 ${h})`}><F d={d} c={`${c}e`} /></g>)}<F d={d} c={c} /><F d={d} c="url(#il-shine)" /></>);
const XL = ({ d, c, w }: { d: string; c: string; w: number }) => (<>{H.map((h) => <g key={h} transform={`translate(0 ${h})`}><L d={d} c={`${c}e`} w={w} /></g>)}<L d={d} c={c} w={w} /></>);
const rr = (x: number, y: number, w: number, h: number, r: number) => page(x, y, w, h, r, r).replace(/L[^V]+V/, `a${r} ${r} 0 0 1 ${r} ${r}V`);
const cc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;

const Tick = ({ x, y, c = 'g', d = 'M-4 .2L-1.2 3L4 -3' }: { x: number; y: number; c?: string; d?: string }) => (<><X d={cc(x, y, 8.5)} c={c} /><G x={x} y={y}><L d={d} c="w" w={3} /></G></>);
const PENCIL: ReactNode = (<>
  {H.map((h) => <g key={h} transform={`translate(0 ${h})`}><G x={33} y={17} a={45}><F d="M-5 -13a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3V4L0 13.5L-5 4z" c="ae" /></G></g>)}
  <G x={33} y={17} a={45}><F d="M-5 -13a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3V4L0 13.5L-5 4z" c="a" /><F d="M-5 4H5L0 13.5z" c="w" /><F d="M-2 9.8H2L0 13.5z" c="d" /><R b={[-5, -11, 10, 3.5]} c="ae" /></G>
</>);
const Printer = () => (<><X d={rr(13, 3, 22, 16, 3.5)} c="p" /><X d={rr(3.5, 14, 41, 20, 7)} c="g" /><C x={37.5} y={20.5} r={2.2} c="a" /><R b={[10, 25.5, 28, 5]} r={2.5} c="d" /><Clip b={[0, 28, 48, 20]}><X d={rr(13, 20, 22, 21.5, 3.5)} c="p" /></Clip><L d="M18.5 34h11" c="g" w={2.8} /></>);

export const f5: Family = {
  id: 'f5', n: 5, name: 'Soft Blocks', inTile: 44,
  why: 'Thick, rounded pieces with a lit face and a solid edge, like keys you can press. Friendly and 3D, with one small warm accent.',
  icons: {
    print: <Printer />,
    pdf: (<><X d={rr(4, 3, 30, 38, 6)} c="p" /><L d="M11 11.5h10M11 33.5h11" c="q" w={3.4} /><X d={rr(9, 17.5, 26, 9, 3)} c="g" /><L d="M14 22h9" c="w" w={3} /><L d="M34 11.5h7M37.5 11.5v21M34 32.5h7" c="a" w={4.2} /></>),
    convert: (<><X d={rr(3.5, 3, 21, 25, 5)} c="p" /><L d="M9.5 10.5h8M9.5 17h5" c="q" w={3.2} /><X d={rr(20.5, 19.5, 24, 22, 5.5)} c="g" /><L d="M27 31l4 4 7.5-8.2" c="w" w={3.8} /><L d="M28 4.5h2.5a6.5 6.5 0 0 1 6.5 6.5M32 8.5l5 5 5-5" c="a" w={3.8} /></>),
    scan: (<>
      <X d={rr(11, 6, 26, 33, 5)} c="p" /><L d="M17.5 13h13M17.5 34h8" c="q" w={3.2} />
      <L d="M5 12V9a4.5 4.5 0 0 1 4.5-4.5M38.5 4.5A4.5 4.5 0 0 1 43 9v3M43 33v3a4.5 4.5 0 0 1-4.5 4.5M9.5 40.5A4.5 4.5 0 0 1 5 36v-3" c="a" w={3.8} /><X d={rr(2.5, 19.5, 43, 6.5, 3.2)} c="g" />
    </>),
    canvas: (<><X d={rr(3.5, 9, 34, 32.5, 7)} c="p" /><C x={14} y={19} r={5.5} c="g" /><F d="M9.5 35.5l7-8.5a1.5 1.5 0 0 1 2.3 0l7 8.5z" c="q" />{PENCIL}</>),
    templates: (<><X d={rr(3.5, 3, 41, 11.5, 4)} c="g" /><X d={rr(3.5, 19.5, 18, 22, 4)} c="p" /><X d={rr(25.5, 19.5, 19, 8.5, 3.5)} c="a" /><X d={rr(25.5, 33, 19, 8.5, 3.5)} c="p" /><L d="M9.5 8.8h13" c="w" w={3} /></>),
    idphotos: (<><X d={rr(3.5, 4, 27, 37, 5.5)} c="p" /><C x={17} y={16.5} r={6} c="g" /><F d={bust(17, 34.5, 9)} c="g" /><X d={rr(34, 4, 10.5, 16, 3.5)} c="g" /><X d={rr(34, 25, 10.5, 16, 3.5)} c="g" />{[4, 25].map((y) => <g key={y}><C x={39.25} y={y + 6} r={2.3} c="w" /><F d={bust(39.25, y + 13, 3.5)} c="w" /></g>)}</>),
    extract: (<><X d={rr(3.5, 3, 35, 29, 6)} c="p" /><C x={12.5} y={11.5} r={3.8} c="a" /><F d="M7.5 28l7.5-9 6 6.5L27.5 17l7 11z" c="q" /><X d={rr(20.5, 18, 24, 23.5, 6)} c="g" /><G x={32.5} y={29.8} k={0.92}><F d={TEE} c="w" /></G></>),
    bills: (<><G y={-1.5}><X d={RECEIPT} c="p" /></G><G x={24} y={16.5} k={1.02}><L d={RUPEE} c="g" w={3.9} /></G><R b={[15, 29.5, 18, 5]} r={2.5} c="a" /></>),
    resume: (<><X d={rr(6, 3, 34, 38.5, 6)} c="p" /><X d={rr(11, 8, 14.5, 14.5, 4)} c="g" /><C x={18.25} y={13} r={2.7} c="w" /><F d={bust(18.25, 21, 4.7)} c="w" /><L d="M30.5 11.5h4M30.5 18h4M13 30h20M13 36h12" c="q" w={3.2} /></>),
    kids: (<>
      <X d={cc(12, 9.5, 6)} c="a" /><X d={cc(36, 9.5, 6)} c="a" /><X d={cc(24, 17, 14)} c="a" /><F d="M17 21.5a7 5.5 0 0 1 14 0a7 5.5 0 0 1-14 0z" c="w" /><C x={18} y={14} r={1.9} c="d" /><C x={30} y={14} r={1.9} c="d" /><F d="M21.5 18.5h5L24 21.5z" c="d" />
      <X d={rr(5, 26, 38, 15.5, 5)} c="p" /><L d="M12 36c3-5 5.5-5 8 0s7 2.5 15-3" c="g" w={3.8} />
    </>),
    study: (<><X d={rr(9.5, 20, 29, 21.5, 5)} c="p" /><L d="M17 35h14" c="q" w={3.2} /><X d="M13 15v9c0 2.5 5 4 11 4s11-1.5 11-4v-9z" c="d" /><X d="M22 3.4a5 5 0 0 1 4 0l17.5 7.2a1.8 1.8 0 0 1 0 3.3L26 21.1a5 5 0 0 1-4 0L4.5 13.9a1.8 1.8 0 0 1 0-3.3z" c="g" /><XL d="M41 14v9.5" c="a" w={3.6} /></>),
    agreements: (<><X d={rr(4.5, 3, 32, 38.5, 6)} c="p" /><L d="M11.5 11h14M11.5 18h9" c="q" w={3.2} /><L d="M10.5 34c1.5-7 5-8.5 4.5-4.5s-1.5 4.5.5 4.5 2-2.5 5-2.5" c="g" w={3.2} /><X d="M28.5 32h12v10l-6-3-6 3z" c="d" /><X d={cc(34.5, 27, 9)} c="g" /><L d="M30.5 27.2l2.8 2.8 5.2-5.6" c="w" w={3.2} /></>),
    connect: (<><X d={rr(9, 15, 18, 10, 3)} c="p" /><X d={rr(3, 23, 34, 14.5, 5.5)} c="g" /><R b={[8, 31, 24, 4.5]} r={2.2} c="d" /><Clip b={[0, 33, 48, 15]}><X d={rr(11, 28, 18, 13.5, 3)} c="p" /></Clip><X d={cc(34, 14, 11)} c="d" /><G x={34} y={14} k={0.68}><L d={RUNE} c="w" w={4.6} /></G></>),
    cloud: (<><G y={-2}><X d={CLOUD} c="g" /></G><L d="M18.5 31V19.5M14 23.5l4.5-4.5 4.5 4.5" c="w" w={3.6} /><L d="M29.5 19.5V31M25 27l4.5 4.5L34 27" c="a" w={3.6} /></>),
    search: (<><XL d="M31.5 30l9 9" c="a" w={7.5} /><X d={cc(20, 19.5, 16.5)} c="g" /><C x={20} y={20} r={10.5} c="ge" /><C x={20} y={20.6} r={10} c="p" /><L d="M14.5 20a5.5 5.5 0 0 1 5.5-5.5" c="w" w={3.2} /></>),
  },
  live: {
    printer: (s) => (<>
      <M run={s === 1 && 'nod'}><X d={rr(13, 3, 22, 16, 3.5)} c="p" /></M><X d={rr(3.5, 14, 41, 20, 7)} c="g" /><C x={37.5} y={20.5} r={2.2} c={s === 3 ? 'r' : s === 1 ? 'w' : 'a'} /><R b={[10, 25.5, 28, 5]} r={2.5} c="d" />
      <Clip b={[0, 28, 48, 20]}><M y={s === 0 ? -13 : 0} run={s === 1 && 'feed'}><X d={rr(13, 20, 22, 21.5, 3.5)} c="p" /><L d="M18.5 34h11" c="g" w={2.8} /></M></Clip>
      <V on={s === 2} at={[37, 34]}><Tick x={37} y={33.5} c="a" /></V><V on={s === 3} at={[37, 34]} run="shake"><Tick x={37} y={33.5} c="r" d="M0 -4.2V.8M0 4.3V4.4" /></V>
    </>),
    save: (s) => (<><X d="M4 27h9.5l2.5 4.5a3 3 0 0 0 2.6 1.5h10.8A3 3 0 0 0 32 31.5l2.5-4.5H44v8a6.5 6.5 0 0 1-6.5 6.5h-27A6.5 6.5 0 0 1 4 35z" c="p" />
      <V on={s < 2} at={[24, 16]} run={s === 1 && 'drop'}><XL d="M24 5.5v15M16.5 14.5l7.5 7 7.5-7" c="g" w={6.5} /></V><V on={s === 2} at={[24, 16]}><XL d="M14 14.5l7.5 7L35 7" c="g" w={7} /></V></>),
    bluetooth: (s) => (<><M o={s === 1 ? 1 : 0} run={s === 1 && 'wave'}><C x={24} y={24} r={20} c="g" /></M><M y={s === 0 ? 2 : 0} k={s === 2 ? 1.18 : 1}><X d={cc(24, 22.5, 15.5)} c={s ? 'g' : 'p'} /><G x={24} y={22.5} k={0.95}><L d={RUNE} c={s ? 'w' : 'q'} w={3.8} /></G></M><V on={s === 2} at={[37, 34]}><Tick x={37} y={34} c="a" /></V></>),
    cloud: (s) => (<><G y={-2}><X d={CLOUD} c="g" /></G><V on={s < 2} at={[24, 25]}><M run={s === 1 && 'rise'}><L d="M18.5 31V19.5M14 23.5l4.5-4.5 4.5 4.5" c="w" w={3.6} /></M><M run={s === 1 && 'drop'}><L d="M29.5 19.5V31M25 27l4.5 4.5L34 27" c="a" w={3.6} /></M></V><V on={s === 2} at={[24, 25]}><XL d="M15.5 24.5l6 6L33.5 18" c="w" w={4.8} /></V></>),
    lock: (s) => (<><M a={s ? 28 : 0} y={s ? -2 : 0} at={[33, 20]}><XL d="M15 21v-7a9 9 0 0 1 18 0v7" c="p" w={5.5} /></M><X d={rr(6.5, 18.5, 35, 23, 7.5)} c={s ? 'g' : 'a'} /><C x={24} y={27.5} r={3.5} c="w" /><L d="M24 28v5.5" c="w" w={3.6} /></>),
  },
};
