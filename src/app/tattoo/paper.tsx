import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Ink, InkHero, NeedleArt } from '@/components/tattoo/ink';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { MIRROR_EXPLAINER, STENCIL_PAPER_PRESETS, STENCIL_PAPER_STEPS, stencilPreset } from '@/lib/tattoos/paper-presets';
import { testStripHtml } from '@/lib/tattoos/studio-docs';
import { useStencilPrefs } from '@/lib/tattoos/studio-store';

/**
 * Stencil paper settings: heat presets (the printer's density 0–15 with tattoo paper mode), mirror, how to
 * load the 4-layer thermal stencil paper, and a test strip to dial a new pack in.
 * The A4 printers have no print-speed setting, so the presets only change heat.
 */
export default function StencilPaperScreen() {
  const { prefs, setPreset, setMirror } = useStencilPrefs();
  const preset = stencilPreset(prefs.preset);

  function printStrip() {
    openPreview({
      title: `Stencil test · ${preset.label}`,
      kind: 'tattoo',
      html: testStripHtml({
        presetLabel: preset.label,
        density: preset.density,
        mirroredNote: prefs.mirror ? 'Printed mirrored: reads right on skin' : 'Printed unmirrored',
      }),
      mirroredDefault: prefs.mirror,
      preset: { paper: 'tattoo', mirrored: prefs.mirror, quality: 'best', content: 'text', heat: preset.density, feed: 'short' },
    });
  }

  return (
    <Screen
      title="Stencil paper"
      eyebrow="Tattoo studio"
      tabBar={false}
      backdrop="flat"
      footer={<PrimaryButton label={`Print test strip · ${preset.label}`} icon="print" onPress={printStrip} />}>
      <InkHero
        eyebrow="Printer settings"
        title="Dial in your paper"
        body="Pick a heat, print the strip on one sheet of stencil paper, transfer it on practice skin, keep what gives clean lines without smudge."
        right={<NeedleArt size={84} />}
      />

      <View style={styles.presets}>
        {STENCIL_PAPER_PRESETS.map((item, index) => {
          const on = item.id === prefs.preset;
          return (
            <Animated.View key={item.id} entering={FadeInDown.delay(index * 60).duration(220)}>
              <AnimatedPressable
                accessibilityLabel={`${item.label}. ${item.hint}`}
                accessibilityState={{ selected: on }}
                onPress={() => setPreset(item.id)}
                style={[styles.preset, on && styles.presetOn]}>
                <View style={styles.heat}>
                  {Array.from({ length: 5 }).map((_, bar) => (
                    <View key={bar} style={[styles.bar, { height: 8 + bar * 5 }, bar < Math.round((item.density / 15) * 5) && styles.barOn]} />
                  ))}
                </View>
                <View style={styles.flex}>
                  <ThemedText type="smallBold" style={{ color: Ink.text }}>
                    {item.label} · heat {item.density}/15
                  </ThemedText>
                  <ThemedText type="caption" style={{ color: Ink.sub }}>
                    {item.hint}
                  </ThemedText>
                </View>
                {on ? <AppIcon name="checkmark-circle" size={22} color={Ink.purple} /> : null}
              </AnimatedPressable>
            </Animated.View>
          );
        })}
      </View>

      <View style={controlStyles.card}>
        <ToggleRow title="Mirror for transfer" hint={MIRROR_EXPLAINER} icon="swap-horizontal" value={prefs.mirror} onChange={setMirror} />
        <ThemedText type="caption" themeColor="textSecondary">
          Print speed: the A4 printers have no speed setting (their command set has none). Darker heat prints a little slower by itself. Let the printer
          cool for a minute between big stencils.
        </ThemedText>
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Loading stencil paper</ThemedText>
        {STENCIL_PAPER_STEPS.map((step, index) => (
          <View key={step} style={styles.step}>
            <View style={styles.stepNumber}>
              <ThemedText type="smallBold" style={styles.onInk}>
                {index + 1}
              </ThemedText>
            </View>
            <ThemedText type="small" style={styles.flex}>
              {step}
            </ThemedText>
          </View>
        ))}
        <PrimaryButton label="Buy tattoo stencil paper" icon="cart" variant="secondary" onPress={() => router.push('/store/tattoo-stencil-paper' as Href)} />
      </View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    presets: { gap: Spacing.two },
    preset: {
      minHeight: 72,
      borderRadius: 22,
      backgroundColor: Ink.card,
      borderWidth: 1,
      borderColor: Ink.line,
      padding: Spacing.three,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.three,
    },
    presetOn: { borderColor: Ink.purple, backgroundColor: Ink.raised },
    heat: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, width: 40 },
    bar: { width: 5, borderRadius: 2, backgroundColor: Ink.line },
    barOn: { backgroundColor: Ink.red },
    step: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
    stepNumber: {
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: Colors.light.primaryInk,
      alignItems: 'center',
      justifyContent: 'center',
    },
    onInk: { color: Colors.light.white },
  })
);
