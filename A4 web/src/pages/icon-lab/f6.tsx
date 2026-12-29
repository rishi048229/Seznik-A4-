/** 6 Offset Print: heavy ink outline over a solid green block that is printed slightly off, like a two-colour press. */
import { bust, C, CLOUD, F, G, L, Clip, M, page, RECEIPT, R, RUNE, RUPEE, V, type Family } from './kit';

const W = 3.6;
/** Outline with its green plate shifted down and right. */
const O = ({ d, c = 'g', bg }: { d: string; c?: string; bg?: boolean }) => (<>{bg && <F d={d} c="bg" />}<g transform="translate(3 3)"><F d={d} c={c} /></g><L d={d} c="k" w={W} /></>);
const Q = ({ d, bg }: { d: string; bg?: boolean }) => <L d={d} c="k" w={W} fill={bg ? 'bg' : 'none'} />;
const box = (x: number, y: number, w: number, h: number) => page(x, y, w, h, 2, 2);
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;

const Printer = () => (<><Q d="M13 14V4h20v10" /><O d={box(4, 14, 38, 19)} /><Q bg d={box(12, 26, 22, 17)} /><Q d="M18 32.5h10M18 37.5h5" /></>);
const Seal = ({ d, c = 'g' }: { d: string; c?: string }) => (<><C x={36} y={35} r={11.5} c="bg" /><C x={36} y={35} r={9} c={c} /><L d={d} c="on" w={W} /></>);

export const f6: Family = {
  id: 'f6', n: 6, name: 'Offset Print', inTile: 40,
  why: 'A heavy ink outline over a green block printed slightly off, like a real two-colour press. Loud, graphic and full of character.',
  icons: {
    print: <Printer />,
    pdf: (<><Q d={page(5, 4, 27, 38, 2, 9)} /><Q d="M12 14h6M12 34h8" /><R b={[12, 20, 24, 9]} c="g" /><Q d="M34 13h8M38 13v23M34 36h8" /></>),
    convert: (<><Q d="M14 30H5V4h18v9" /><Q d="M12 12h4M12 19h2" /><O bg d={box(20, 22, 21, 19)} /><Q d="M26 31l3.5 3.5 6-6.5M29 4.5h1.5a6 6 0 0 1 6 6v3M31 9l5.5 5.5L42 9" /></>),
    scan: (<><Q d="M4 13V4h9M35 4h9v9M44 35v9h-9M13 44H4v-9" /><R b={[14, 11, 20, 26]} c="g" /><L d="M3 24h42" c="bg" w={9.5} /><Q d="M3 24h42" /></>),
    canvas: (<><Q d="M22 9H4v33h33V25" /><C x={14.5} y={20} r={5.5} c="g" /><F d="M10 38l9-11 9 11z" c="g" /><Q bg d="M38 4l6.5 6.5L28.5 26.5l-8.5 2 2-8.5z" /><Q d="M33 9l6.5 6.5" /></>),
    templates: (<><O d={box(4, 4, 37, 11)} /><Q d={box(4, 22, 14, 20)} /><O d={box(25, 22, 16, 19)} /></>),
    idphotos: (<><O d={box(4, 5, 23, 36)} /><C x={15.5} y={17} r={5} c="k" /><F d={bust(15.5, 34, 7.5)} c="k" /><Q d={box(34, 5, 10, 14)} /><Q d={box(34, 27, 10, 14)} /></>),
    extract: (<><Q d="M13 31H4V4h34v8" /><F d="M6 29l9-12 5 6v6z" c="g" /><C x={12} y={11.5} r={2.6} c="k" /><O bg d={box(20, 19, 21, 22)} /><Q d="M26 26h9M30.5 26v9" /></>),
    bills: (<><O d={RECEIPT} /><G x={24} y={20}><L d={RUPEE} c="k" w={W} /></G></>),
    resume: (<><Q d={box(6, 4, 34, 39)} /><R b={[12, 10, 14, 15]} c="g" /><C x={19} y={14.5} r={3.3} c="k" /><F d={bust(19, 25, 5.8)} c="k" /><Q d="M32 12h1.5M32 20h1.5M13 32h20M13 37.5h11" /></>),
    kids: (<><g transform="translate(2.5 2)"><C x={24} y={18} r={13} c="g" /></g><Q d="M11.5 14A5.5 5.5 0 1 1 17 6.3M36.5 14A5.5 5.5 0 1 0 31 6.3M11 23a13.5 13.5 0 1 1 26 0" /><C x={19} y={17} r={2.3} c="k" /><C x={29} y={17} r={2.3} c="k" /><Q bg d={box(5, 26, 38, 17)} /><Q d="M12 37c3-5 5.5-5 8 0s7 2 15-3" /></>),
    study: (<><O d="M24 5l20 9-20 9L4 14z" /><Q d="M12 19v9c0 3 5 5 12 5s12-2 12-5v-9M44 14v12" /><Q d="M14 41h20" /></>),
    agreements: (<><Q d="M21 43H5V4h29v12" /><Q d="M12 13h14M12 20.5h8M11 35c1.5-7 5-8.5 4.5-4.5s-1.5 4.5.5 4.5" /><Q bg d="M28.5 34v10l6-3 6 3V34" /><O d={ring(34.5, 28, 8.5)} bg /></>),
    connect: (<><Q d="M9 25v-7h7" /><O d={box(4, 25, 31, 13)} /><Q bg d={box(10, 33, 19, 10)} /><C x={33.5} y={14} r={14} c="bg" /><O d={ring(33, 13.5, 10)} /><G x={33} y={13.5} k={0.64}><L d={RUNE} c="k" w={5} /></G></>),
    cloud: (<><O d={CLOUD} /><Q d="M18.5 32.5V22M14.5 25.5l4-4 4 4M29.5 22v10.5M25.5 29l4 4 4-4" /></>),
    search: (<><O d={ring(20, 20, 15)} /><L d="M32 32l11 11" c="k" w={6.5} /><Q d="M13 20a7 7 0 0 1 7-7" /></>),
  },
  live: {
    printer: (s) => (<><M run={s === 1 && 'nod'}><Q d="M13 14V4h20v10" /></M><O d={box(4, 14, 38, 19)} c={s === 3 ? 'e' : 'g'} /><Clip b={[0, 24.2, 48, 24]}><M y={s === 0 ? -14 : 0} o={s === 0 ? 0 : 1} run={s === 1 && 'feed'}><Q bg d={box(12, 26, 22, 17)} /><Q d="M18 32.5h10M18 37.5h5" /></M></Clip><Q d="M12 26h22" />
      <V on={s === 2} at={[36, 35]}><Seal d="M31.5 35.3l3.2 3.2 6-6.6" /></V><V on={s === 3} at={[36, 35]} run="shake"><Seal c="e" d="M36 30v5M36 40v.1" /></V></>),
    save: (s) => (<><g transform="translate(3 3)"><R b={[5, 30, 36, 12]} c="g" /></g><Q d="M5 28v14h36V28" /><V on={s < 2} at={[23, 18]} run={s === 1 && 'drop'}><Q d="M23 5v25M14 21l9 9 9-9" /></V><V on={s === 2} at={[23, 18]}><g transform="translate(3 3)"><L d="M11 18l9 9L36 9" c="g" w={6} /></g><L d="M11 18l9 9L36 9" c="k" w={5} /></V></>),
    bluetooth: (s) => (<><M o={s === 1 ? 1 : 0} run={s === 1 && 'wave'}><C x={24} y={24} r={20} c="g" /></M><M x={s ? 3 : 0} y={s ? 3 : 0} o={s ? 1 : 0}><C x={23} y={23} r={17} c="g" /></M><Q d={ring(23, 23, 17)} /><G x={23} y={23}><L d={RUNE} c="k" w={W} /></G><V on={s === 2} at={[36, 35]}><Seal d="M31.5 35.3l3.2 3.2 6-6.6" /></V></>),
    cloud: (s) => (<><g transform="translate(3 3)"><M o={s ? 1 : 0.3}><F d={CLOUD} c="g" /></M></g><Q d={CLOUD} /><V on={s < 2} at={[24, 27]}><M run={s === 1 && 'rise'}><Q d="M18.5 32.5V22M14.5 25.5l4-4 4 4" /></M><M run={s === 1 && 'drop'}><Q d="M29.5 22v10.5M25.5 29l4 4 4-4" /></M></V><V on={s === 2} at={[24, 27]}><L d="M16 27l5.5 5.5L33 21" c="k" w={5} /></V></>),
    lock: (s) => (<><M a={s ? 28 : 0} y={s ? -2 : 0} at={[31, 20]}><Q d="M14 21v-7a9 9 0 0 1 18 0v7" /></M><O d={box(6, 21, 34, 21)} bg c={s ? 'g' : 'g'} /><Q d="M23 29v6" /></>),
  },
};
