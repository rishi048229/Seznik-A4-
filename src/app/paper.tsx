import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { A4Sheet } from '@/components/a4-sheet';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { PrimaryButton } from '@/components/primary-button';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import {
  MONTH_NAMES,
  PAPER_SECTIONS,
  PAPER_TYPES,
  type LineWeight,
  type MathsOp,
  type PaperOptions,
  type PaperSectionId,
  type PaperTypeId,
  defaultPaperOptions,
  isPaperTypeId,
  paperDocTitle,
  paperHtml,
  paperInfo,
  paperPageCount,
  paperPreviewSvg,
  paperThumbSvg,
  switchPaperType,
} from '@/lib/printables/paper';

const WEIGHT_OPTIONS: { value: LineWeight; label: string; hint: string }[] = [
  { value: 'light', label: 'Light', hint: 'Thin lines' },
  { value: 'normal', label: 'Normal', hint: 'Everyday' },
  { value: 'dark', label: 'Dark', hint: 'Bold lines' },
];

const OP_OPTIONS: { value: MathsOp; label: string }[] = [
  { value: 'add', label: 'Add' },
  { value: 'sub', label: 'Subtract' },
  { value: 'mul', label: 'Multiply' },
  { value: 'mix', label: 'Mixed' },
];

const DIGIT_OPTIONS: { value: '1' | '2' | '3'; label: string }[] = [
  { value: '1', label: '1 digit' },
  { value: '2', label: '2 digits' },
  { value: '3', label: '3 digits' },
];

const COUNT_OPTIONS: { value: '20' | '30' | '40'; label: string }[] = [
  { value: '20', label: '20' },
  { value: '30', label: '30' },
  { value: '40', label: '40' },
];

const START_HOURS = [5, 6, 7, 8];
const END_HOURS = [18, 20, 22, 23];

function hourText(hour: number) {
  if (hour === 12) return '12 pm';
  return hour < 12 ? `${hour} am` : `${hour - 12} pm`;
}

export default function PaperScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const [initialType] = useState<PaperTypeId>(() => (isPaperTypeId(params.type) ? params.type : 'wide-ruled'));
  const [type, setType] = useState<PaperTypeId>(initialType);
  const [section, setSection] = useState<PaperSectionId>(() => paperInfo(initialType).section);
  const [opts, setOpts] = useState<PaperOptions>(() => defaultPaperOptions(initialType));
  const [page, setPage] = useState(0);

  const info = paperInfo(type);
  const pageCount = paperPageCount(type, opts);
  const shownPage = Math.min(page, pageCount - 1);
  const previewXml = paperPreviewSvg(type, opts, shownPage);
  const sectionTypes = PAPER_TYPES.filter((item) => item.section === section);

  function update(patch: Partial<PaperOptions>) {
    setOpts((current) => ({ ...current, ...patch }));
  }

  function choose(id: PaperTypeId) {
    setType(id);
    setPage(0);
    setOpts((current) => switchPaperType(id, current));
  }

  function shiftMonth(delta: number) {
    const index = opts.year * 12 + opts.month + delta;
    update({ year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 });
  }

  function print() {
    openPreview({
      title: paperDocTitle(type, opts),
      kind: 'template',
      html: paperHtml(type, opts),
      preset: { content: 'text' },
      pageCount,
    });
  }

  const pagesNote =
    type === 'monthly-calendar'
      ? 'Each extra page is the next month.'
      : type === 'maths-worksheet'
        ? 'Each sheet gets new problems.'
        : type === 'letter-tracing' || type === 'number-tracing'
          ? 'Rows continue across pages.'
          : 'Prints the same page again.';

  return (
    <Screen
      title="Paper & worksheets"
      eyebrow="Print"
      subtitle="Ruled, grid, practice and planner pages, true to size on A4."
      tabBar={false}
      backdrop="quiet"
      footer={<PrimaryButton label="Print" icon="print" onPress={print} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {PAPER_SECTIONS.map((item) => (
          <Chip key={item.id} label={item.title} selected={item.id === section} onPress={() => setSection(item.id)} />
        ))}
      </ScrollView>

      <Animated.View key={section} entering={FadeIn.duration(Motion.enterMs)}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tiles}
          accessibilityRole="radiogroup">
          {sectionTypes.map((item) => (
            <PaperTile key={item.id} id={item.id} selected={item.id === type} onPress={() => choose(item.id)} />
          ))}
        </ScrollView>
      </Animated.View>

      <View style={styles.previewWrap}>
        <A4Sheet>
          <Animated.View key={type} entering={FadeIn.duration(Motion.enterMs)} style={StyleSheet.absoluteFill}>
            <SvgXml xml={previewXml} width="100%" height="100%" />
          </Animated.View>
        </A4Sheet>
        <View style={styles.previewInfo}>
          <ThemedText type="smallBold">{info.name}</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {pageCount > 1 ? `Page ${shownPage + 1} of ${pageCount}` : '1 page'} · A4, true to size
          </ThemedText>
        </View>
        {pageCount > 1 ? (
          <View style={styles.center}>
            <Stepper label="Page" value={shownPage + 1} max={pageCount} onChange={(value) => setPage(value - 1)} />
          </View>
        ) : null}
      </View>

      <View style={controlStyles.card}>
        {type === 'letter-tracing' ? (
          <SettingGroup title="Text to trace" note="Each word or letter gets its own rows. Example: A B C, or cat dog.">
            <TextInput
              value={opts.traceText}
              onChangeText={(traceText) => update({ traceText })}
              placeholder="A B C"
              placeholderTextColor={Colors.light.muted}
              autoCapitalize="none"
              style={controlStyles.input}
            />
          </SettingGroup>
        ) : null}

        {type === 'maths-worksheet' ? (
          <>
            <SettingGroup title="Sums">
              <Segmented options={OP_OPTIONS} value={opts.mathsOp} onChange={(mathsOp) => update({ mathsOp })} columns={2} />
            </SettingGroup>
            <SettingGroup title="Number size">
              <Segmented
                options={DIGIT_OPTIONS}
                value={String(opts.mathsDigits) as '1' | '2' | '3'}
                onChange={(value) => update({ mathsDigits: Number(value) as 1 | 2 | 3 })}
              />
            </SettingGroup>
            <SettingGroup title="Problems per sheet">
              <Segmented
                options={COUNT_OPTIONS}
                value={String(opts.mathsCount) as '20' | '30' | '40'}
                onChange={(value) => update({ mathsCount: Number(value) as 20 | 30 | 40 })}
              />
            </SettingGroup>
            <ToggleRow
              title="Answer key"
              hint="Adds the answers on a separate page"
              icon="key"
              value={opts.answerKey}
              onChange={(answerKey) => update({ answerKey })}
            />
            <PrimaryButton
              label="New problems"
              icon="shuffle"
              variant="secondary"
              onPress={() => update({ seed: opts.seed + 1 })}
            />
          </>
        ) : null}

        {type === 'monthly-calendar' ? (
          <>
            <SettingGroup title="Month">
              <View style={styles.monthRow}>
                <RoundButton icon="chevron-back" label="Previous month" onPress={() => shiftMonth(-1)} />
                <ThemedText type="subheading" style={styles.monthLabel} accessibilityLiveRegion="polite">
                  {MONTH_NAMES[opts.month]} {opts.year}
                </ThemedText>
                <RoundButton icon="chevron-forward" label="Next month" onPress={() => shiftMonth(1)} />
              </View>
            </SettingGroup>
            <SettingGroup title="Week starts on">
              <Segmented
                options={[
                  { value: 'mon', label: 'Monday' },
                  { value: 'sun', label: 'Sunday' },
                ]}
                value={opts.weekStart}
                onChange={(weekStart) => update({ weekStart })}
              />
            </SettingGroup>
          </>
        ) : null}

        {type === 'habit-tracker' ? (
          <>
            <SettingGroup title="Habits" note="One per line. Leave empty to write them by hand.">
              <TextInput
                value={opts.habits}
                onChangeText={(habits) => update({ habits })}
                placeholder={'Drink water\nRead 20 minutes\nWalk'}
                placeholderTextColor={Colors.light.muted}
                multiline
                style={[controlStyles.input, styles.multiline]}
              />
            </SettingGroup>
            <SettingGroup title="Rows">
              <Stepper label="Rows" value={opts.habitRows} min={3} max={20} onChange={(habitRows) => update({ habitRows })} />
            </SettingGroup>
          </>
        ) : null}

        {type === 'daily-schedule' ? (
          <>
            <SettingGroup title="Day starts at">
              <Segmented
                options={START_HOURS.map((hour) => ({ value: String(hour), label: hourText(hour) }))}
                value={String(opts.startHour)}
                onChange={(value) => update({ startHour: Number(value) })}
              />
            </SettingGroup>
            <SettingGroup title="Day ends at">
              <Segmented
                options={END_HOURS.map((hour) => ({ value: String(hour), label: hourText(hour) }))}
                value={String(opts.endHour)}
                onChange={(value) => update({ endHour: Number(value) })}
              />
            </SettingGroup>
          </>
        ) : null}

        {type === 'isometric' ? (
          <SettingGroup title="Style">
            <Segmented
              options={[
                { value: 'lines', label: 'Triangles' },
                { value: 'dots', label: 'Dots' },
              ]}
              value={opts.isoStyle}
              onChange={(isoStyle) => update({ isoStyle })}
            />
          </SettingGroup>
        ) : null}

        {info.spacings ? (
          <SettingGroup title={info.spacingLabel ?? 'Spacing'}>
            <Segmented
              options={info.spacings.map((value) => ({ value: String(value), label: `${value} mm` }))}
              value={String(opts.spacing)}
              onChange={(value) => update({ spacing: Number(value) })}
            />
          </SettingGroup>
        ) : null}

        <SettingGroup title="Line darkness" note="The printer prints black only, so darker means thicker lines.">
          <Segmented options={WEIGHT_OPTIONS} value={opts.weight} onChange={(weight) => update({ weight })} />
        </SettingGroup>

        <SettingGroup title={type === 'monthly-calendar' ? 'Heading (optional)' : 'Title (optional)'}>
          <TextInput
            value={opts.title}
            onChangeText={(title) => update({ title })}
            placeholder={type === 'monthly-calendar' ? 'Shown above the month' : 'Printed at the top'}
            placeholderTextColor={Colors.light.muted}
            maxLength={60}
            style={controlStyles.input}
          />
        </SettingGroup>

        {info.header ? (
          <ToggleRow
            title="Name and date line"
            hint="Adds Name ____ Date ____ at the top"
            icon="person"
            value={opts.header}
            onChange={(header) => update({ header })}
          />
        ) : null}

        <SettingGroup title={type === 'maths-worksheet' ? 'Sheets' : 'Pages'} note={pagesNote}>
          <Stepper label="Pages" value={opts.pages} min={1} max={10} onChange={(pages) => update({ pages })} />
        </SettingGroup>
      </View>
    </Screen>
  );
}

function PaperTile({ id, selected, onPress }: { id: PaperTypeId; selected: boolean; onPress: () => void }) {
  const info = paperInfo(id);
  return (
    <AnimatedPressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${info.name}. ${info.blurb}`}
      onPress={onPress}
      style={[styles.tile, selected && styles.tileOn]}>
      <View style={styles.thumb}>
        <SvgXml xml={paperThumbSvg(id)} width="100%" height="100%" />
      </View>
      <ThemedText type="caption" numberOfLines={2} style={[styles.tileLabel, selected && styles.tileLabelOn]}>
        {info.name}
      </ThemedText>
    </AnimatedPressable>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: 'chevron-back' | 'chevron-forward';
  label: string;
  onPress: () => void;
}) {
  return (
    <AnimatedPressable accessibilityLabel={label} onPress={onPress} style={styles.round}>
      <AppIcon name={icon} size={22} color={Colors.light.text} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  chips: {
    gap: Spacing.two,
    paddingVertical: 2,
  },
  tiles: {
    gap: 10,
    paddingVertical: 4,
  },
  tile: {
    width: 100,
    padding: 8,
    gap: 6,
    borderRadius: 18,
    backgroundColor: Glass.fillStrong,
    borderWidth: 2,
    borderColor: Glass.border,
    boxShadow: Glass.shadow,
    alignItems: 'center',
  },
  tileOn: {
    borderColor: Colors.light.primaryInk,
    backgroundColor: Colors.light.backgroundElement,
  },
  thumb: {
    width: 70,
    aspectRatio: 92 / 130,
    backgroundColor: Colors.light.paper,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.light.border,
    overflow: 'hidden',
  },
  tileLabel: {
    textAlign: 'center',
    minHeight: 32,
    color: Colors.light.text,
  },
  tileLabelOn: {
    color: Colors.light.primaryDark,
    fontFamily: BrandFonts.semibold,
  },
  previewWrap: {
    gap: 10,
    paddingVertical: Spacing.two,
  },
  previewInfo: {
    alignItems: 'center',
    gap: 2,
  },
  center: {
    alignItems: 'center',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  monthLabel: {
    flex: 1,
    textAlign: 'center',
  },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multiline: {
    minHeight: 104,
    paddingTop: 12,
    paddingBottom: 12,
    textAlignVertical: 'top',
  },
})
);
