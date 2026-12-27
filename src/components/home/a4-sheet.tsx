/**
 * A small drawn A4 sheet (1 : 1.414) that shows what kind of page something is: an affidavit, a worksheet,
 * a notice, labels and so on. Used for recents, templates and print-inbox rows on Home and the tabs.
 * Always white paper with dark ink, in both colour schemes, like the printed page.
 */
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { PrintKind } from '@/lib/printer/types';
import type { TemplateCategory } from '@/lib/canvas/template-kit';

export type SheetArt =
  | 'legal'
  | 'notice'
  | 'study'
  | 'kids'
  | 'letter'
  | 'certificate'
  | 'labels'
  | 'photo'
  | 'stencil'
  | 'pdf'
  | 'invoice'
  | 'poster'
  | 'form';

const INK = '#141B18';
const LINE = '#D6DCD8';
const SOFT = '#8A938E';

/** What a printed or saved item looks like, from its kind. */
export function artForKind(kind: PrintKind | string | undefined): SheetArt {
  switch (kind) {
    case 'image':
      return 'photo';
    case 'tattoo':
      return 'stencil';
    case 'invoice':
      return 'invoice';
    case 'label':
      return 'labels';
    case 'canvas':
    case 'template':
      return 'poster';
    case 'web':
      return 'letter';
    default:
      return 'pdf';
  }
}

/** What a canvas template looks like, from its category. */
export function artForCategory(category: TemplateCategory): SheetArt {
  switch (category) {
    case 'Notices & orders':
      return 'notice';
    case 'Certificates':
      return 'certificate';
    case 'Forms & registers':
      return 'form';
    case 'Legal':
      return 'legal';
    case 'Study':
      return 'study';
    case 'Kids':
      return 'kids';
    case 'Cards & labels':
      return 'labels';
    case 'Letterheads & office':
      return 'letter';
    default:
      return 'poster';
  }
}

function Bar({ w, h = 3, c = LINE, mt = 4, align }: { w: number; h?: number; c?: string; mt?: number; align?: 'center' | 'right' }) {
  return (
    <View
      style={{
        width: `${w}%`,
        height: h,
        backgroundColor: c,
        borderRadius: 2,
        marginTop: mt,
        alignSelf: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
      }}
    />
  );
}

function Lines({ widths, mt = 4 }: { widths: number[]; mt?: number }) {
  return (
    <>
      {widths.map((w, i) => (
        <Bar key={i} w={w} mt={mt} />
      ))}
    </>
  );
}

function Body({ art, s }: { art: SheetArt; s: number }) {
  // `s` scales stroke sizes for tiny and large sheets.
  const h = (n: number) => Math.max(1.5, n * s);
  switch (art) {
    case 'legal':
      return (
        <>
          <Bar w={48} h={h(4)} c={INK} mt={0} align="center" />
          <Bar w={30} h={h(2.5)} c={SOFT} mt={h(3)} align="center" />
          <View style={[styles.stamp, { height: h(10), marginTop: h(6) }]} />
          <Lines widths={[96, 100, 92, 100, 88, 70]} mt={h(4)} />
          <Bar w={38} h={h(3)} c={INK} mt={h(8)} align="right" />
        </>
      );
    case 'notice':
      return (
        <>
          <View style={{ height: h(11), borderRadius: 2, backgroundColor: INK }} />
          <Bar w={58} h={h(5)} c="#C93D26" mt={h(6)} align="center" />
          <Lines widths={[100, 94, 100, 86, 98, 72]} mt={h(4)} />
        </>
      );
    case 'study':
      return (
        <>
          <Bar w={58} h={h(4)} c={INK} mt={0} />
          <View style={[styles.grid, { marginTop: h(6), gap: h(4) }]}>
            {['#FFE2D9', '#D9F1E3', '#E4ECFF', '#FFF2C6'].map((c) => (
              <View key={c} style={{ width: '46%', height: h(20), borderRadius: 3, backgroundColor: c }} />
            ))}
          </View>
          <Lines widths={[90, 100, 78]} mt={h(5)} />
        </>
      );
    case 'kids':
      return (
        <View style={styles.center}>
          <View style={{ width: '60%', aspectRatio: 1, borderRadius: 999, borderWidth: h(1.4), borderColor: INK, marginTop: h(4) }} />
          <View style={[styles.row, { gap: h(6), marginTop: h(6) }]}>
            <View style={{ width: h(14), height: h(14), borderRadius: 3, borderWidth: h(1.2), borderColor: INK }} />
            <View style={{ width: h(14), height: h(14), borderRadius: 999, borderWidth: h(1.2), borderColor: INK }} />
            <View style={{ width: h(14), height: h(14), transform: [{ rotate: '45deg' }], borderWidth: h(1.2), borderColor: INK }} />
          </View>
          <Bar w={70} mt={h(8)} align="center" />
        </View>
      );
    case 'letter':
      return (
        <>
          <View style={styles.between}>
            <Bar w={30} h={h(4)} c="#00B451" mt={0} />
            <Bar w={22} mt={0} />
          </View>
          <Bar w={36} mt={h(8)} />
          <Bar w={28} />
          <Lines widths={[100, 96, 100, 90, 100, 60]} mt={h(4)} />
        </>
      );
    case 'certificate':
      return (
        <View style={[styles.cert, { borderWidth: h(2), padding: h(4) }]}>
          <View style={{ width: h(14), height: h(14), borderRadius: 999, backgroundColor: '#FFE2A6', alignSelf: 'center' }} />
          <Bar w={60} h={h(4)} c={INK} mt={h(5)} align="center" />
          <Bar w={80} mt={h(5)} align="center" />
          <Bar w={66} mt={h(4)} align="center" />
        </View>
      );
    case 'labels':
      return (
        <View style={[styles.grid, { gap: h(3) }]}>
          {Array.from({ length: 10 }, (_, i) => (
            <View key={i} style={[styles.label, { height: h(15), padding: h(2) }]}>
              <Bar w={70} h={h(2.5)} c={INK} mt={0} />
              <Bar w={50} h={h(2)} mt={h(2)} />
            </View>
          ))}
        </View>
      );
    case 'photo':
      return (
        <View style={[styles.grid, { gap: h(3), flex: 1 }]}>
          {['#B6E6CA', '#FFE2D9', '#E4ECFF', '#FFF2C6'].map((c) => (
            <View key={c} style={{ width: '47%', height: '48%', borderRadius: 2, backgroundColor: c }} />
          ))}
        </View>
      );
    case 'stencil':
      return (
        <View style={styles.center}>
          <View style={{ width: '56%', aspectRatio: 0.8, borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: 999, borderBottomRightRadius: 999, borderWidth: h(1.4), borderColor: INK, marginTop: h(6) }} />
          <View style={{ width: h(1.4), height: '30%', backgroundColor: INK, marginTop: -h(30) }} />
          <Bar w={64} h={h(1.6)} c="#7C4DFF" mt={h(14)} align="center" />
        </View>
      );
    case 'invoice':
      return (
        <>
          <View style={styles.between}>
            <View style={{ width: h(12), height: h(12), borderRadius: 3, backgroundColor: '#00B451' }} />
            <Bar w={34} h={h(4)} c={INK} mt={0} />
          </View>
          <View style={{ marginTop: h(6), height: h(2), backgroundColor: INK }} />
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={[styles.row, { gap: h(3) }]}>
              <Bar w={58} />
              <Bar w={16} />
              <Bar w={18} c="#B6BDB9" />
            </View>
          ))}
          <View style={{ marginTop: h(6), alignSelf: 'flex-end', width: '46%', height: h(9), borderRadius: 2, backgroundColor: '#D9F1E3' }} />
        </>
      );
    case 'poster':
      return (
        <>
          <View style={{ height: '34%', borderRadius: 3, backgroundColor: '#D9F1E3' }} />
          <Bar w={70} h={h(5)} c={INK} mt={h(6)} />
          <Lines widths={[100, 86, 92]} mt={h(4)} />
          <View style={{ marginTop: h(6), width: h(16), height: h(16), borderRadius: 2, borderWidth: h(1.2), borderColor: INK }} />
        </>
      );
    case 'form':
      return (
        <>
          <Bar w={52} h={h(4)} c={INK} mt={0} align="center" />
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} style={[styles.row, { gap: h(3), marginTop: h(5), alignItems: 'flex-end' }]}>
              <Bar w={26} c={SOFT} mt={0} />
              <View style={{ flex: 1, height: 1, backgroundColor: INK }} />
            </View>
          ))}
          <View style={{ marginTop: h(7), height: h(16), borderWidth: 1, borderColor: LINE, borderRadius: 2 }} />
        </>
      );
    default:
      return (
        <>
          <Bar w={64} h={h(4)} c={INK} mt={0} />
          <Lines widths={[100, 92, 100, 96, 88, 100, 70]} mt={h(4)} />
        </>
      );
  }
}

/** A real-looking A4 sheet. `width` in dp; the height follows the A4 ratio. */
export function A4Sheet({ art, width = 72, style }: { art: SheetArt; width?: number; style?: StyleProp<ViewStyle> }) {
  const s = width / 84;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.sheet, { width, height: Math.round(width * 1.414), padding: Math.max(5, Math.round(width * 0.09)) }, style]}>
      <Body art={art} s={s} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    overflow: 'hidden',
    boxShadow: '0 1px 2px rgba(20, 27, 24, 0.12), 0 6px 14px -6px rgba(20, 27, 24, 0.2)',
  },
  stamp: {
    borderWidth: 1,
    borderColor: INK,
    backgroundColor: '#ECF0EE',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  row: {
    flexDirection: 'row',
  },
  between: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
  },
  cert: {
    flex: 1,
    borderColor: '#E3B341',
    borderRadius: 3,
  },
  label: {
    width: '47%',
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 3,
  },
});
