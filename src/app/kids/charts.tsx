import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { RevealOnMount } from '@/components/reveal';
import { Screen } from '@/components/screen';
import { Motion } from '@/constants/motion';
import { Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { alphabetChartHtml, chartPageCount, type ChartKind, type ChartStyle } from '@/lib/printables/kids';

const KIND_OPTIONS: { value: ChartKind; label: string; hint: string }[] = [
  { value: 'english', label: 'ABC', hint: 'English' },
  { value: 'hindi', label: 'अ आ इ', hint: 'Hindi' },
  { value: 'numbers', label: '1–100', hint: 'Count' },
  { value: 'tables', label: 'Tables', hint: '2 to 20' },
];

const STYLE_OPTIONS: { value: ChartStyle; label: string; hint: string }[] = [
  { value: 'outline', label: 'To colour', hint: 'Hollow letters' },
  { value: 'solid', label: 'Solid', hint: 'Black letters' },
];

const TITLES: Record<ChartKind, string> = {
  english: 'ABC chart',
  hindi: 'Hindi varnamala chart',
  numbers: 'Numbers 1 to 100',
  tables: 'Multiplication tables',
};

export default function ChartsScreen() {
  const [kind, setKind] = useState<ChartKind>('english');
  const [style, setStyle] = useState<ChartStyle>('outline');
  const [words, setWords] = useState(true);
  const [from, setFrom] = useState(2);
  const [to, setTo] = useState(10);

  const input = { kind, style, words, from, to };
  const pages = chartPageCount(input);

  function print() {
    const title = kind === 'tables' ? `Tables ${from} to ${to}` : TITLES[kind];
    openPreview({ title, kind: 'template', html: alphabetChartHtml(input), preset: { content: 'text' } });
  }

  return (
    <Screen
      title="Charts"
      eyebrow="Kids corner"
      subtitle="Big, bold charts for the wall or the study table. Hollow letters are ready to colour in."
      tabBar={false}
      backdrop="quiet"
      footer={<PrimaryButton label={pages > 1 ? `Preview & print ${pages} pages` : 'Preview & print'} icon="print" onPress={print} />}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
        <View style={controlStyles.card}>
          <SettingGroup title="Chart">
            <Segmented options={KIND_OPTIONS} value={kind} onChange={setKind} />
          </SettingGroup>
          <SettingGroup title="Letters">
            <Segmented options={STYLE_OPTIONS} value={style} onChange={setStyle} />
          </SettingGroup>
          {kind === 'english' || kind === 'hindi' ? (
            <ToggleRow
              title="Picture words"
              hint={kind === 'hindi' ? 'अ अनार, आ आम, क कबूतर' : 'A for Apple, B for Ball'}
              icon="text"
              value={words}
              onChange={setWords}
            />
          ) : null}
        </View>

        {kind === 'tables' ? (
          <RevealOnMount style={controlStyles.card}>
            <SettingGroup title="From table">
              <Stepper
                label="From"
                value={from}
                min={1}
                max={20}
                onChange={(value) => {
                  setFrom(value);
                  if (to < value) setTo(value);
                }}
              />
            </SettingGroup>
            <SettingGroup title="To table" note="Nine tables fit on a page.">
              <Stepper label="To" value={to} min={from} max={20} onChange={setTo} />
            </SettingGroup>
          </RevealOnMount>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
})
);
