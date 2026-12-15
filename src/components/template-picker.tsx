import { ScrollView, StyleSheet, View, type DimensionValue } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { A4_RATIO, Brand, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';

/**
 * A drawn miniature of an A4 template, so people pick a design by its look.
 * Everything prints in black on thermal paper, so thumbnails stay black, grey and white too.
 */
export type ThumbSpec = {
  /** How the title sits: solid black bar, grey band, centred, left-aligned, or none. */
  header?: 'bar' | 'band' | 'center' | 'left' | 'none';
  /** Body shape. */
  layout?: 'single' | 'sidebar-left' | 'sidebar-right' | 'two-col' | 'table' | 'grid' | 'fold' | 'letter' | 'card';
  /** Where a photo or logo sits, if any. */
  photo?: 'left' | 'right' | 'center';
  /** Page frame. */
  border?: 'thin' | 'double' | 'ornate' | 'thick';
  /** Underline section headings. */
  rules?: boolean;
  /** Landscape page (cards, certificates). */
  landscape?: boolean;
};

export type TemplateOption<T extends string> = {
  value: T;
  label: string;
  hint?: string;
  thumb: ThumbSpec;
  tag?: string;
};

type Props<T extends string> = {
  options: TemplateOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** A horizontal row of drawn A4 thumbnails. The chosen one gets a green frame and a tick. */
export function TemplatePicker<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <AnimatedPressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.hint ? `${option.label}. ${option.hint}` : option.label}
            onPress={() => onChange(option.value)}
            style={styles.item}>
            <View style={[styles.frame, selected && styles.frameOn]}>
              <TemplateThumb spec={option.thumb} />
              {selected ? (
                <View style={styles.tick}>
                  <AppIcon name="checkmark" size={14} color={Colors.light.white} accent={Colors.light.white} />
                </View>
              ) : null}
              {option.tag ? (
                <View style={styles.tag}>
                  <ThemedText type="caption" style={styles.tagText}>
                    {option.tag}
                  </ThemedText>
                </View>
              ) : null}
            </View>
            <ThemedText type="smallBold" numberOfLines={1} style={[styles.label, selected && styles.labelOn]}>
              {option.label}
            </ThemedText>
            {option.hint ? (
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1} style={styles.label}>
                {option.hint}
              </ThemedText>
            ) : null}
          </AnimatedPressable>
        );
      })}
    </ScrollView>
  );
}

const INK = '#1F1F1F';
const GREY = '#BDBDBD';
const SOFT = '#E6E6E6';

function Line({ w, dark, h = 3, center }: { w: DimensionValue; dark?: boolean; h?: number; center?: boolean }) {
  return <View style={{ width: w, height: h, borderRadius: 2, backgroundColor: dark ? INK : GREY, alignSelf: center ? 'center' : 'flex-start' }} />;
}

function Lines({ count, rules, center }: { count: number; rules?: boolean; center?: boolean }) {
  const widths: DimensionValue[] = ['92%', '78%', '86%', '64%', '90%', '72%', '82%', '58%'];
  return (
    <View style={thumb.lines}>
      <View style={rules ? thumb.ruled : undefined}>
        <Line w="42%" dark h={3} center={center} />
      </View>
      {Array.from({ length: count }, (_, i) => (
        <Line key={i} w={widths[i % widths.length]} center={center} />
      ))}
    </View>
  );
}

function Photo({ size = 16 }: { size?: number }) {
  return <View style={[thumb.photo, { width: size, height: size * 1.25 }]} />;
}

function Header({ spec }: { spec: ThumbSpec }) {
  const header = spec.header ?? 'left';
  const photo = spec.photo;
  if (header === 'none') return null;
  if (header === 'bar' || header === 'band') {
    return (
      <View style={[thumb.bar, header === 'band' && thumb.band]}>
        {photo === 'left' ? <Photo size={12} /> : null}
        <View style={thumb.flexGap}>
          <View style={{ width: '62%', height: 4, borderRadius: 2, backgroundColor: header === 'bar' ? Colors.light.white : INK }} />
          <View style={{ width: '40%', height: 2, borderRadius: 1, backgroundColor: header === 'bar' ? '#9A9A9A' : '#8A8A8A' }} />
        </View>
        {photo === 'right' ? <Photo size={12} /> : null}
      </View>
    );
  }
  const centered = header === 'center';
  return (
    <View style={[thumb.head, centered && thumb.headCenter]}>
      {photo === 'left' || (photo === 'center' && centered) ? <Photo size={14} /> : null}
      <View style={[thumb.flexGap, centered && thumb.center]}>
        <Line w="66%" dark h={5} center={centered} />
        <Line w="44%" h={2} center={centered} />
      </View>
      {photo === 'right' ? <Photo size={14} /> : null}
    </View>
  );
}

function Body({ spec }: { spec: ThumbSpec }) {
  const layout = spec.layout ?? 'single';
  switch (layout) {
    case 'sidebar-left':
    case 'sidebar-right': {
      const side = (
        <View style={thumb.side}>
          {spec.photo === 'center' ? <Photo size={14} /> : null}
          <Lines count={3} />
          <Lines count={2} />
        </View>
      );
      return (
        <View style={thumb.cols}>
          {layout === 'sidebar-left' ? side : null}
          <View style={thumb.main}>
            <Lines count={4} rules={spec.rules} />
            <Lines count={3} rules={spec.rules} />
          </View>
          {layout === 'sidebar-right' ? side : null}
        </View>
      );
    }
    case 'two-col':
      return (
        <View style={thumb.cols}>
          <View style={thumb.main}>
            <Lines count={4} rules={spec.rules} />
            <Lines count={2} rules={spec.rules} />
          </View>
          <View style={thumb.main}>
            <Lines count={3} rules={spec.rules} />
            <Lines count={3} rules={spec.rules} />
          </View>
        </View>
      );
    case 'table':
      return (
        <View style={thumb.stack}>
          <View style={thumb.cols}>
            <View style={thumb.main}>
              <Line w="70%" />
              <Line w="50%" />
            </View>
            <View style={thumb.main}>
              <Line w="60%" />
              <Line w="40%" />
            </View>
          </View>
          <View style={thumb.table}>
            <View style={thumb.tableHead} />
            {Array.from({ length: 5 }, (_, i) => (
              <View key={i} style={thumb.tableRow} />
            ))}
          </View>
          <View style={thumb.totals}>
            <Line w="40%" />
            <Line w="40%" dark />
          </View>
        </View>
      );
    case 'grid':
      return (
        <View style={thumb.grid}>
          {Array.from({ length: spec.landscape ? 6 : 10 }, (_, i) => (
            <View key={i} style={thumb.cell}>
              <Line w="70%" dark h={2} />
              <Line w="50%" h={2} />
            </View>
          ))}
        </View>
      );
    case 'fold':
      return (
        <View style={thumb.stack}>
          <View style={[thumb.half, thumb.flip]}>
            <Lines count={2} center />
          </View>
          <View style={thumb.foldLine} />
          <View style={thumb.half}>
            <Lines count={3} center />
          </View>
        </View>
      );
    case 'letter':
      return (
        <View style={thumb.stack}>
          <View style={thumb.letterTop}>
            <Line w="34%" />
            <Line w="26%" />
          </View>
          <Line w="54%" dark />
          <Lines count={6} />
          <View style={thumb.sign}>
            <Line w="30%" />
          </View>
        </View>
      );
    case 'card':
      return (
        <View style={[thumb.stack, thumb.cardBody]}>
          <Line w="70%" dark h={5} center />
          <Line w="48%" center />
          <Line w="58%" center />
          <View style={thumb.sign}>
            <Line w="28%" />
          </View>
        </View>
      );
    default:
      return (
        <View style={thumb.stack}>
          <Lines count={4} rules={spec.rules} center={spec.header === 'center'} />
          <Lines count={3} rules={spec.rules} center={spec.header === 'center'} />
        </View>
      );
  }
}

export function TemplateThumb({ spec, width = 96 }: { spec: ThumbSpec; width?: number }) {
  const height = spec.landscape ? width * A4_RATIO : width / A4_RATIO;
  const border = spec.border;
  return (
    <View style={[thumb.paper, { width, height }]}>
      <View
        style={[
          thumb.inner,
          border === 'thin' && thumb.thin,
          border === 'thick' && thumb.thick,
          border === 'double' && thumb.double,
          border === 'ornate' && thumb.ornate,
        ]}>
        <View style={[thumb.content, border === 'double' && thumb.doubleInner]}>
          <Header spec={spec} />
          <Body spec={spec} />
        </View>
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  row: { gap: Spacing.two, paddingRight: Spacing.three, paddingVertical: 2 },
  item: { width: 108, gap: 2 },
  frame: {
    padding: 5,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.light.border,
    backgroundColor: Brand.grey100,
    alignItems: 'center',
    justifyContent: 'center',
    height: 148,
  },
  frameOn: { borderColor: Colors.light.primaryInk, backgroundColor: Brand.mint },
  tick: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.light.primaryInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    backgroundColor: Brand.peach,
  },
  tagText: { color: Brand.ink, fontSize: 10, lineHeight: 14 },
  label: { textAlign: 'center' },
  labelOn: { color: Colors.light.primaryDark },
})
);

const thumb = themedStyles(() =>
  StyleSheet.create({
  paper: {
    backgroundColor: Colors.light.paper,
    borderRadius: 3,
    padding: 4,
    boxShadow: Glass.shadow,
    overflow: 'hidden',
  },
  inner: { flex: 1 },
  content: { flex: 1, padding: 3, gap: 5 },
  thin: { borderWidth: 1, borderColor: INK },
  thick: { borderWidth: 2.5, borderColor: INK },
  double: { borderWidth: 1.5, borderColor: INK, padding: 1.5 },
  doubleInner: { borderWidth: 0.75, borderColor: INK },
  ornate: { borderWidth: 1.5, borderColor: INK, borderStyle: 'dashed', borderRadius: 4 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: INK, padding: 4, marginHorizontal: -3, marginTop: -3 },
  band: { backgroundColor: SOFT },
  head: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 3, borderBottomWidth: 1, borderBottomColor: INK },
  headCenter: { flexDirection: 'column' },
  center: { alignItems: 'center', alignSelf: 'stretch' },
  flexGap: { flex: 1, gap: 2 },
  photo: { backgroundColor: '#D4D4D4', borderWidth: 0.75, borderColor: INK },
  lines: { gap: 2 },
  ruled: { borderBottomWidth: 0.75, borderBottomColor: INK, paddingBottom: 1.5 },
  stack: { flex: 1, gap: 5 },
  cols: { flex: 1, flexDirection: 'row', gap: 4 },
  side: { width: '34%', backgroundColor: SOFT, padding: 3, gap: 5, marginVertical: -3, marginLeft: -3 },
  main: { flex: 1, gap: 5 },
  table: { borderWidth: 0.75, borderColor: INK },
  tableHead: { height: 5, backgroundColor: INK },
  tableRow: { height: 5, borderTopWidth: 0.5, borderTopColor: GREY },
  totals: { alignItems: 'flex-end', gap: 2 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 2, alignContent: 'flex-start' },
  cell: { width: '48%', height: 18, borderWidth: 0.75, borderColor: GREY, padding: 2, gap: 2, justifyContent: 'center' },
  half: { flex: 1, justifyContent: 'center' },
  flip: { transform: [{ rotate: '180deg' }] },
  foldLine: { borderTopWidth: 1, borderTopColor: GREY, borderStyle: 'dashed' },
  letterTop: { alignItems: 'flex-end', gap: 2 },
  sign: { alignItems: 'flex-end', marginTop: 'auto' },
  cardBody: { justifyContent: 'center', alignItems: 'center' },
})
);
