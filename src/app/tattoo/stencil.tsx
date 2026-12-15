import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { vision, type StencilMode } from 'thermal-printer';

import { showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { pickPhoto } from '@/lib/documents/pick';
import { saveCustomTattoo } from '@/lib/storage/custom-tattoos';

type Source = { uri: string; name: string };

/** Keeps the stencil after the cache is cleared. */
async function keepFile(uri: string, id: string) {
  const folder = new Directory(Paths.document, 'stencils');
  if (!folder.exists) folder.create({ intermediates: true });
  const target = new File(folder, `${id}.png`);
  await new File(uri).copy(target);
  return target.uri;
}

export default function StencilScreen() {
  const [source, setSource] = useState<Source | null>(null);
  const [cutout, setCutout] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [mode, setMode] = useState<StencilMode>('lines');
  const [detail, setDetail] = useState(3);
  const [thickness, setThickness] = useState(2);
  const [removeBg, setRemoveBg] = useState(false);
  const [clean, setClean] = useState(true);
  const [showOriginal, setShowOriginal] = useState(false);
  const [working, setWorking] = useState(false);
  const run = useRef(0);
  const available = vision.isAvailable();

  async function choose(fromCamera: boolean) {
    try {
      const payload = await pickPhoto(fromCamera);
      if (!payload?.uri) return;
      setSource({ uri: payload.uri, name: payload.title });
      setCutout(null);
      setResult(null);
    } catch (error) {
      showError('Could not open the photo', error, 'Try again.');
    }
  }

  // Remake the stencil whenever the photo or a setting changes; only the latest run is shown.
  useEffect(() => {
    if (!source || !available) return;
    const ticket = ++run.current;
    const timer = setTimeout(() => {
      setWorking(true);
      void (async () => {
        try {
          let input = source.uri;
          if (removeBg) {
            const cut = cutout ?? (await vision.removeBackground(source.uri, { background: 'transparent' })).uri;
            if (ticket !== run.current) return;
            if (!cutout) setCutout(cut);
            input = cut;
          }
          const made = await vision.makeStencil(input, { mode, detail, thickness, clean });
          if (ticket === run.current) setResult(made.uri);
        } catch (error) {
          if (ticket === run.current) {
            if (removeBg) setRemoveBg(false);
            showError('Could not make the stencil', error, 'Try again.');
          }
        } finally {
          if (ticket === run.current) setWorking(false);
        }
      })();
    }, 250);
    return () => clearTimeout(timer);
  }, [available, clean, cutout, detail, mode, removeBg, source, thickness]);

  async function applyStencil() {
    if (!result || !source) return;
    try {
      const id = `custom-${Date.now()}`;
      const uri = await keepFile(result, id);
      const base = source.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 28) || 'Photo';
      await saveCustomTattoo({ id, name: `${base} stencil`, uri, createdAt: Date.now() });
      router.replace(`/tattoo/${id}` as Href);
    } catch (error) {
      showError('Could not save the stencil', error, 'Try again.');
    }
  }

  const footer = source ? (
    <PrimaryButton label="Use this stencil" icon="checkmark-circle" disabled={!result || working} onPress={() => void applyStencil()} />
  ) : null;

  return (
    <Screen title="Photo to stencil" eyebrow="Tattoo studio" tabBar={false} backdrop="peach" footer={footer}>
      {!available ? (
        <View style={controlStyles.card}>
          <ThemedText type="subheading">Update the app</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Photo to stencil runs on your phone and needs the latest A4 Print app. Install the new version and open this again.
          </ThemedText>
        </View>
      ) : null}

      {!source ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.intro}>
          <View style={styles.introArt}>
            <AppIcon name="color-wand" size={56} color={Colors.light.primaryInk} accent={Colors.light.accent} />
          </View>
          <ThemedText type="heading" style={styles.center}>
            Any photo, ready to trace
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            A client&apos;s reference, a sketch on paper or a portrait. We turn it into clean black lines you can print on stencil paper.
          </ThemedText>
          <View style={styles.pickRow}>
            <PrimaryButton label="Gallery" icon="images" onPress={() => void choose(false)} style={styles.flex} />
            <PrimaryButton label="Camera" icon="camera" variant="secondary" onPress={() => void choose(true)} style={styles.flex} />
          </View>
        </Animated.View>
      ) : (
        <>
          <View style={styles.compare}>
            <View style={styles.canvas}>
              {showOriginal || !result ? (
                <Image source={{ uri: removeBg && cutout ? cutout : source.uri }} style={styles.image} contentFit="contain" />
              ) : (
                <Image source={{ uri: result }} style={styles.image} contentFit="contain" transition={150} />
              )}
              {working ? (
                <View style={styles.working}>
                  <ActivityIndicator color={Colors.light.primaryInk} />
                  <ThemedText type="caption">Drawing lines…</ThemedText>
                </View>
              ) : null}
            </View>
            <View style={styles.compareRow}>
              <AnimatedPressable
                accessibilityLabel={showOriginal ? 'Show stencil' : 'Show original photo'}
                onPress={() => setShowOriginal((value) => !value)}
                style={styles.smallButton}>
                <AppIcon name={showOriginal ? 'brush' : 'image'} size={18} color={Colors.light.text} />
                <ThemedText type="smallBold">{showOriginal ? 'Stencil' : 'Original'}</ThemedText>
              </AnimatedPressable>
              <AnimatedPressable accessibilityLabel="Pick another photo" onPress={() => void choose(false)} style={styles.smallButton}>
                <AppIcon name="swap-horizontal" size={18} color={Colors.light.text} />
                <ThemedText type="smallBold">Change photo</ThemedText>
              </AnimatedPressable>
            </View>
          </View>

          <View style={controlStyles.card}>
            <SettingGroup title="Style">
              <Segmented
                options={[
                  { value: 'lines', label: 'Linework', hint: 'Sketch lines' },
                  { value: 'outline', label: 'Outline', hint: 'Edges only' },
                  { value: 'solid', label: 'Blackwork', hint: 'Solid areas' },
                ]}
                value={mode}
                onChange={setMode}
              />
            </SettingGroup>
            <SettingGroup title="Detail" note="Lower keeps only the main lines. Higher keeps hair, texture and shading lines.">
              <Stepper label="Detail" value={detail} min={1} max={5} onChange={setDetail} />
            </SettingGroup>
            <SettingGroup title="Line thickness">
              <Stepper label="Thickness" value={thickness} min={1} max={5} onChange={setThickness} />
            </SettingGroup>
            <ToggleRow
              title="Remove background"
              hint="Keeps only the person or object. The first time, Google downloads a small model."
              icon="cut"
              value={removeBg}
              onChange={setRemoveBg}
            />
            <ToggleRow title="Clean up specks" hint="Removes tiny dots and noise" icon="sparkles" value={clean} onChange={setClean} />
          </View>
        </>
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
