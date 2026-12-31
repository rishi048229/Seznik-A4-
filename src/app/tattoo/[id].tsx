import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { type Href, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { vision } from 'thermal-printer';

import { attempt } from '@/lib/attempt';
import { showError } from '@/lib/dialog';
import { A4Sheet } from '@/components/a4-sheet';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TattooArt } from '@/components/tattoo-art';
import { ThemedText } from '@/components/themed-text';
import { customToDesign, getTattooById } from '@/constants/tattoos/catalog';
import type { TattooDesign } from '@/constants/tattoos/types';
import { cardBleed } from '@/constants/layout';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { loadCustomTattoos } from '@/lib/storage/custom-tattoos';
import { loadFavorites, toggleFavorite } from '@/lib/storage/favorites';
import { SHEET_MM, maxCopies, tattooFileUri, tattooSheetHtml } from '@/lib/tattoos/print-html';
import { MIRROR_EXPLAINER, STENCIL_PAPER_PRESETS, stencilPreset } from '@/lib/tattoos/paper-presets';
import { useStencilPrefs } from '@/lib/tattoos/studio-store';
import { PLACEMENTS as BODY_PLACEMENTS, placementFor, sizeHint } from '@/lib/tattoos/placements';

type Use = 'stencil' | 'temporary';
type Lines = 'drawn' | 'bold' | 'outline';

const STENCIL_STEPS = [
  'Load thermal stencil paper (purple carbon sheet). Take off the tissue layer.',
  'Print with "Mirror for transfer" on. New paper? Print a test strip first: Tattoos, then Stencil paper.',
  'Clean and shave the skin, then apply stencil solution.',
  'Press the purple side on the skin, smooth it, and peel off slowly. Let it dry before tattooing.',
];

const TEMPORARY_STEPS = [
  'Print on temporary tattoo transfer paper. The app mirrors it for you.',
  'Cut around the design, leaving a small border.',
  'Peel the clear film and press the design onto clean, dry skin.',
  'Hold a wet cloth on it for 30 seconds, then peel slowly.',
];

/** One sheet holds up to 19 cm; bigger pieces go through the stencil maker, which tiles them. */
const PLACEMENTS = BODY_PLACEMENTS.filter((place) => place.cm <= 19);

export default function TattooDetailScreen() {
  const { id, cm } = useLocalSearchParams<{ id: string; cm?: string }>();
  const [design, setDesign] = useState<TattooDesign | undefined>(id ? getTattooById(id) : undefined);
  // The artist's own designs are read from storage: until then this is loading, not "not found".
  const [looking, setLooking] = useState(Boolean(id?.startsWith('custom-')));
  const [favorite, setFavorite] = useState(false);
  const [use, setUse] = useState<Use>('stencil');
  const [widthCm, setWidthCm] = useState(() => Math.min(19, Math.max(2, Math.round(Number(cm) || 9))));
  const [count, setCount] = useState(1);
  const [lines, setLines] = useState<Lines>('drawn');
  // Mirror ON for transfers (see MIRROR_EXPLAINER) and the heat preset: the artist's remembered choices for their paper.
  const { prefs, setPreset: setHeat, setMirror: setMirrorStencil } = useStencilPrefs();
  const { preset: heat, mirror: mirrorStencil } = prefs;
  const [cutLines, setCutLines] = useState(true);
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites().then((ids) => setFavorite(Boolean(id && ids.includes(id))));
      if (id?.startsWith('custom-')) {
        void loadCustomTattoos().then((items) => {
          const match = items.find((item) => item.id === id);
          if (match) setDesign(customToDesign(match));
          setLooking(false);
        }, () => setLooking(false));
      }
    }, [id])
  );

  const fits = maxCopies(widthCm);
  const copies = Math.min(count, fits);
  const mirrored = use === 'temporary' ? true : mirrorStencil;
  // Preview tiles at the same fraction of the A4 width as on paper.
  const tileFraction = Math.min(1, (widthCm * 10) / SHEET_MM.width);
  const sheetWidth = 252;
  const tile = Math.max(18, Math.floor(sheetWidth * tileFraction * 0.92));
  const steps = use === 'stencil' ? STENCIL_STEPS : TEMPORARY_STEPS;

  const countOptions = useMemo(
    () => [1, 2, 4, 6, 9].filter((value) => value === 1 || value <= fits).map((value) => ({ value: String(value), label: String(value) })),
    [fits]
  );

  if (!design) {
    return (
      <Screen title="Tattoo" tabBar={false} backdrop="peach">
        {looking ? <ActivityIndicator color={Colors.light.primaryInk} /> : <EmptyState icon="sparkles" title="Design not found" message="Go back and pick another design." />}
      </Screen>
    );
  }

  async function print() {
    if (!design || busy) return;
    setBusy(true);
    const done = await attempt(async () => {
      let imageUri: string | undefined;
      if (lines !== 'drawn') {
        if (!vision.isAvailable()) throw new Error('Bold and outline lines need the latest Seznik A4 app.');
        const source = await tattooFileUri(design);
        const made = await vision.makeStencil(source, {
          mode: lines === 'bold' ? 'solid' : 'outline',
          detail: 3,
          thickness: lines === 'bold' ? 2 : 1,
          clean: true,
        });
        imageUri = made.uri;
      }
      const html = await tattooSheetHtml(design, { widthCm, count: copies, cutLines, label: use === 'stencil' }, imageUri);
      openPreview({
        title: `${design.name} · ${widthCm} cm`,
        kind: 'tattoo',
        html,
        mirroredDefault: mirrored,
        preset: { paper: 'tattoo', mirrored, quality: 'best', content: 'text', heat: stencilPreset(heat).density },
      });
    });
    if (!done.ok) {
      showError('Could not prepare the print', done.error, 'Try again.');
    }
    setBusy(false);
  }

  const footer = (
    <PrimaryButton
      label={busy ? 'Preparing…' : use === 'stencil' ? 'Print stencil' : 'Print tattoo'}
      icon="print"
      disabled={busy}
      onPress={() => void print()}
    />
  );

  return (
    <Screen
      title={design.name}
      eyebrow={design.custom ? 'Your design' : `${design.category} flash`}
      tabBar={false}
      backdrop="peach"
      footer={footer}
      headerRight={
        <AnimatedPressable
          accessibilityLabel={favorite ? 'Remove from favourites' : 'Save to favourites'}
          accessibilityState={{ selected: favorite }}
          onPress={() => void toggleFavorite(design.id).then((ids) => setFavorite(ids.includes(design.id)))}
          style={[styles.fav, favorite && styles.favOn]}>
          <AppIcon name="heart" size={22} selected={favorite} color={favorite ? '#C2412A' : Colors.light.text} accent={favorite ? '#C2412A' : Colors.light.textSecondary} />
        </AnimatedPressable>
      }>
      <View style={styles.hero}>
        <TattooArt design={design} size={220} />
      </View>
      <View style={styles.actions}>
        {!design.custom ? (
          <PrimaryButton
            label="Edit lines"
            icon="color-wand"
            variant="secondary"
            compact
            onPress={() => router.push(`/tattoo/stencil?design=${design.id}` as Href)}
            style={styles.flex}
          />
        ) : null}
        <PrimaryButton
          label="Book client"
          icon="calendar"
          variant="secondary"
          compact
          onPress={() => router.push(`/tattoo/clients?design=${encodeURIComponent(design.id)}&name=${encodeURIComponent(design.name)}&cm=${widthCm}` as Href)}
          style={styles.flex}
        />
      </View>

      <View style={controlStyles.card}>
        <SettingGroup title="What are you printing?">
          <Segmented
            options={[
              { value: 'stencil', label: 'Stencil', hint: 'For tattooing' },
              { value: 'temporary', label: 'Temporary', hint: 'Transfer paper' },
            ]}
            value={use}
            onChange={setUse}
          />
        </SettingGroup>

        <SettingGroup
          title="Size on skin"
          note={`${widthCm} × ${widthCm} cm at most. The design keeps its shape. ${sizeHint(placementFor(widthCm), widthCm) ?? ''}`}>
          <Stepper label={`${widthCm} cm wide`} value={widthCm} min={2} max={19} onChange={setWidthCm} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={cardBleed.row} contentContainerStyle={styles.placements}>
            {PLACEMENTS.map((place) => (
              <AnimatedPressable
                key={place.id}
                accessibilityLabel={`${place.label}, ${place.cm} centimetres`}
                accessibilityState={{ selected: widthCm === place.cm }}
                onPress={() => setWidthCm(place.cm)}
                style={[styles.place, widthCm === place.cm && styles.placeOn]}>
                <ThemedText type="smallBold" style={widthCm === place.cm ? styles.placeTextOn : undefined}>
                  {place.label}
                </ThemedText>
                <ThemedText type="caption" style={widthCm === place.cm ? styles.placeTextOn : styles.placeHint}>
                  {place.cm} cm
                </ThemedText>
              </AnimatedPressable>
            ))}
          </ScrollView>
        </SettingGroup>

        <SettingGroup title="Lines" note={lines === 'drawn' ? undefined : 'Made on your phone just before printing.'}>
          <Segmented
            options={[
              { value: 'drawn', label: 'As drawn' },
              { value: 'bold', label: 'Bold', hint: 'Thicker' },
              { value: 'outline', label: 'Outline', hint: 'Edges only' },
            ]}
            value={lines}
            onChange={setLines}
          />
        </SettingGroup>

        <SettingGroup title="Copies on one A4" note={fits === 1 ? 'At this size only one fits on a sheet.' : `Up to ${fits} fit at this size.`}>
          <Segmented options={countOptions} value={String(copies)} onChange={(value) => setCount(Number(value))} />
        </SettingGroup>

        {use === 'stencil' ? (
          <>
            <ToggleRow title="Mirror for transfer" hint={MIRROR_EXPLAINER} icon="swap-horizontal" value={mirrorStencil} onChange={setMirrorStencil} />
            <SettingGroup title="Stencil paper heat" note={`${stencilPreset(heat).hint} Heat ${stencilPreset(heat).density} of 15.`}>
              <Segmented options={STENCIL_PAPER_PRESETS.map((item) => ({ value: item.id, label: item.label }))} value={heat} onChange={setHeat} />
            </SettingGroup>
          </>
        ) : null}
        <ToggleRow title="Cut lines" hint="A thin dashed box around each design" icon="cut" value={cutLines} onChange={setCutLines} />
      </View>

      <View style={styles.sheetCard}>
        <ThemedText type="label" themeColor="textSecondary" style={styles.center}>
          {mirrored ? 'Mirrored, as it will print' : 'As it will print'}
        </ThemedText>
        <A4Sheet mirrored={mirrored}>
          <View style={styles.sheetGrid}>
            {Array.from({ length: copies }).map((_, index) => (
              <View key={index} style={cutLines ? styles.cutBox : undefined}>
                <TattooArt design={design} size={tile} />
              </View>
            ))}
          </View>
        </A4Sheet>
        {busy ? <ActivityIndicator color={Colors.light.primaryInk} /> : null}
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">{use === 'stencil' ? 'Stencil transfer' : 'How to apply'}</ThemedText>
        {steps.map((step, index) => (
          <View key={step} style={styles.step}>
            <View style={styles.stepNumber}>
              <ThemedText type="smallBold" style={styles.stepNumberText}>
                {index + 1}
              </ThemedText>
            </View>
            <ThemedText type="small" style={styles.flex}>
              {step}
            </ThemedText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  hero: {
    alignSelf: 'center',
    padding: Spacing.three,
    borderRadius: 28,
    backgroundColor: Colors.light.paper,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  placements: {
    flexDirection: 'row',
    gap: 8,
    ...cardBleed.content,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  place: {
    minHeight: 48,
    minWidth: 64,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeOn: {
    backgroundColor: Colors.light.primarySolid,
    borderColor: Colors.light.primarySolid,
  },
  placeTextOn: {
    color: Colors.light.onPrimary,
  },
  placeHint: {
    color: Colors.light.textSecondary,
  },
  sheetCard: {
    gap: 10,
    paddingVertical: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
  sheetGrid: {
    flex: 1,
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    justifyContent: 'center',
    gap: 4,
  },
  cutBox: {
    borderWidth: 0.5,
    borderStyle: 'dashed',
    borderColor: '#000',
    padding: 1,
  },
  fav: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  favOn: {
    backgroundColor: Colors.light.accentSoft,
    borderColor: 'rgba(194, 65, 42, 0.3)',
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.light.primarySolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    color: Colors.light.onPrimary,
  },
  flex: {
    flex: 1,
  },
})
);
