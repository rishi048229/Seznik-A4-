import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { vision } from 'thermal-printer';

import { attempt } from '@/lib/attempt';
import { showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { pickPhotos, toDataUri } from '@/lib/printables/image-data';
import { colouringPageHtml } from '@/lib/printables/kids';

type LineMode = 'outline' | 'lines';

export default function ColouringScreen() {
  const [source, setSource] = useState<string | null>(null);
  const [cutout, setCutout] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [mode, setMode] = useState<LineMode>('outline');
  const [detail, setDetail] = useState(2);
  const [thickness, setThickness] = useState(3);
  const [removeBg, setRemoveBg] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [working, setWorking] = useState(false);
  const [title, setTitle] = useState('');
  const [printing, setPrinting] = useState(false);
  const run = useRef(0);
  const available = vision.isAvailable();

  async function choose(camera: boolean) {
    const done = await attempt(async () => {
      const [picked] = await pickPhotos({ camera });
      if (!picked) return;
      setSource(picked.uri);
      setCutout(null);
      setResult(null);
      setShowOriginal(false);
    });
    if (!done.ok) {
      showError('Could not open the photo', done.error, 'Try again.');
    }
  }

  // Redraw whenever the photo or a setting changes; only the latest run is shown.
  useEffect(() => {
    if (!source || !available) return;
    const ticket = ++run.current;
    const timer = setTimeout(() => {
      setWorking(true);
      void (async () => {
        const done = await attempt(async () => {
          let input = source;
          if (removeBg) {
            const cut = cutout ?? (await vision.removeBackground(source, { background: '#FFFFFF' })).uri;
            if (ticket !== run.current) return;
            if (!cutout) setCutout(cut);
            input = cut;
          }
          const made = await vision.makeStencil(input, { mode, detail, thickness, clean: true });
          if (ticket === run.current) setResult(made.uri);
        });
        if (!done.ok) {
          if (ticket === run.current) {
            if (removeBg) setRemoveBg(false);
            showError('Could not make the colouring page', done.error, 'Try again.');
          }
        }
        if (ticket === run.current) setWorking(false);
      })();
    }, 250);
    return () => clearTimeout(timer);
  }, [available, cutout, detail, mode, removeBg, source, thickness]);

  async function print() {
    if (!result) return;
    setPrinting(true);
    const done = await attempt(async () => {
      const data = await toDataUri(result, 'image/png');
      openPreview({ title: title.trim() || 'Colouring page', kind: 'template', html: colouringPageHtml(data, title), preset: { content: 'text' } });
    });
    if (!done.ok) {
      showError('Could not prepare the page', done.error, 'Try again.');
    }
    setPrinting(false);
  }

  const footer = source ? (
    <PrimaryButton label="Print colouring page" icon="print" disabled={!result || working || printing} onPress={() => void print()} />
  ) : null;

  return (
    <Screen title="Colouring page" eyebrow="Kids corner" tabBar={false} backdrop="quiet" footer={footer}>
      {!available ? (
        <View style={controlStyles.card}>
          <ThemedText type="subheading">Update the app</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Colouring pages are drawn on your phone and need the latest A4 Print app. Install the new version and open this again.
          </ThemedText>
        </View>
      ) : null}

      {!source ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.intro}>
          <View style={styles.introArt}>
            <AppIcon name="color-palette" size={56} color={Colors.light.primaryInk} accent={Colors.light.accent} />
          </View>
          <ThemedText type="heading" style={styles.center}>
            Any photo, ready to colour
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            A pet, a toy, a family photo or a favourite cartoon. We draw clean outlines your child can colour in.
          </ThemedText>
          <View style={styles.pickRow}>
            <PrimaryButton label="Gallery" icon="images" onPress={() => void choose(false)} style={styles.flex} />
            <PrimaryButton label="Camera" icon="camera" variant="secondary" onPress={() => void choose(true)} style={styles.flex} />
          </View>
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          <View style={styles.compare}>
            <View style={styles.canvas}>
              {showOriginal || !result ? (
                <Image source={{ uri: removeBg && cutout ? cutout : source }} style={styles.image} contentFit="contain" />
              ) : (
                <Image source={{ uri: result }} style={styles.image} contentFit="contain" transition={150} />
              )}
              {working ? (
                <View style={styles.working}>
                  <ActivityIndicator color={Colors.light.primaryInk} />
                  <ThemedText type="caption">Drawing outlines…</ThemedText>
                </View>
              ) : null}
            </View>
            <View style={styles.compareRow}>
              <AnimatedPressable
                accessibilityLabel={showOriginal ? 'Show colouring page' : 'Show original photo'}
                onPress={() => setShowOriginal((value) => !value)}
                style={styles.smallButton}>
                <AppIcon name={showOriginal ? 'color-palette' : 'image'} size={18} color={Colors.light.text} />
                <ThemedText type="smallBold">{showOriginal ? 'Colouring' : 'Original'}</ThemedText>
              </AnimatedPressable>
              <AnimatedPressable accessibilityLabel="Pick another photo" onPress={() => void choose(false)} style={styles.smallButton}>
                <AppIcon name="swap-horizontal" size={18} color={Colors.light.text} />
                <ThemedText type="smallBold">Change photo</ThemedText>
              </AnimatedPressable>
            </View>
          </View>

          <View style={controlStyles.card}>
            <SettingGroup title="Lines">
              <Segmented
                options={[
                  { value: 'outline', label: 'Outlines', hint: 'Big shapes, easy' },
                  { value: 'lines', label: 'Sketch', hint: 'More lines' },
                ]}
                value={mode}
                onChange={setMode}
              />
            </SettingGroup>
            <SettingGroup title="Detail" note="Keep it low for small children: fewer, bigger shapes to colour.">
              <Stepper label="Detail" value={detail} min={1} max={5} onChange={setDetail} />
            </SettingGroup>
            <SettingGroup title="Line thickness">
              <Stepper label="Thickness" value={thickness} min={1} max={5} onChange={setThickness} />
            </SettingGroup>
            <ToggleRow
              title="Remove background"
              hint="Keeps only the person, pet or toy. The first time, Google downloads a small model."
              icon="cut"
              value={removeBg}
              onChange={setRemoveBg}
            />
          </View>

          <View style={controlStyles.card}>
            <SettingGroup title="Title" note="Optional. Prints in big outlined letters at the top. Name and date lines go at the bottom.">
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="My pet Bruno"
                placeholderTextColor={Colors.light.muted}
                style={controlStyles.input}
                accessibilityLabel="Title"
              />
            </SettingGroup>
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  intro: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.four,
  },
  introArt: {
    width: 112,
    height: 112,
    borderRadius: 36,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: Glass.shadow,
    marginBottom: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
  pickRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignSelf: 'stretch',
    marginTop: Spacing.three,
  },
  flex: {
    flex: 1,
  },
  stack: {
    gap: Spacing.three,
  },
  compare: {
    gap: Spacing.two,
  },
  canvas: {
    aspectRatio: 1,
    borderRadius: 24,
    backgroundColor: Colors.light.paper,
    borderWidth: 1,
    borderColor: Colors.light.border,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  working: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  compareRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  smallButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
})
);
