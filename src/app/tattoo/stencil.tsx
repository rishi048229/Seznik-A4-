import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { vision } from 'thermal-printer';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Ink, InkChip, InkHero, NeedleArt } from '@/components/tattoo/ink';
import { ThemedText } from '@/components/themed-text';
import { getTattooById } from '@/constants/tattoos/catalog';
import { cardBleed } from '@/constants/layout';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { showError, toast } from '@/lib/dialog';
import { pickPhoto } from '@/lib/documents/pick';
import { openPreview } from '@/lib/open-preview';
import { saveCustomTattoo } from '@/lib/storage/custom-tattoos';
import { maskToPngFile, photoPixels, readText, svgPixels } from '@/lib/tattoos/app-image';
import { MIRROR_EXPLAINER, STENCIL_PAPER_PRESETS, stencilPreset } from '@/lib/tattoos/paper-presets';
import { PLACEMENTS, placementById, sizeHint } from '@/lib/tattoos/placements';
import { tattooFileUri } from '@/lib/tattoos/print-html';
import { inkCoverage, makeStencilMask, trimToInk, type Pixels, type StencilMode } from '@/lib/tattoos/stencil-core';
import { fitsOneSheet, sizeLabel, stencilPrintHtml, tilePlan } from '@/lib/tattoos/stencil-sheets';
import { useStencilPrefs } from '@/lib/tattoos/studio-store';
import { isSvgFile, sanitizeSvg } from '@/lib/tattoos/svg-sanitize';

type Source = { name: string; kind: 'photo' | 'svg' | 'flash'; uri?: string; svg?: { svg: string; width: number; height: number } };
type Result = { uri: string; width: number; height: number; coverage: number };

/** Long side the maths runs at on the phone: enough for a 19 cm print at the printer's 8 dots/mm. */
const WORK_PX = 1200;
const SHEET_PX = 260;

/** Keeps the stencil after the cache is cleared. */
function keepFile(uri: string, id: string) {
  const folder = new Directory(Paths.document, 'stencils');
  if (!folder.exists) folder.create({ intermediates: true });
  const target = new File(folder, `${id}.png`);
  new File(uri).copySync(target);
  return target.uri;
}

/**
 * Stencil maker: a photo, drawing, SVG or flash design → clean stencil lines, sized in cm for a body
 * placement, mirrored for transfer, split across sheets when it is big, and printed at true size on
 * thermal stencil paper. The line maths is shared with the website (lib/tattoos/stencil-core).
 */
export default function StencilScreen() {
  const params = useLocalSearchParams<{ design?: string }>();
  const [source, setSource] = useState<Source | null>(null);
  const [pixels, setPixels] = useState<Pixels | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [mode, setMode] = useState<StencilMode>('lines');
  const [detail, setDetail] = useState(3);
  const [thickness, setThickness] = useState(2);
  const [threshold, setThreshold] = useState(50);
  const [clean, setClean] = useState(true);
  const [invert, setInvert] = useState(false);
  const [removeBg, setRemoveBg] = useState(false);
  // Heat preset and mirror are the artist's standing choices for their paper: remembered.
  const { prefs, setPreset, setMirror } = useStencilPrefs();
  const { preset, mirror } = prefs;
  const [placementId, setPlacementId] = useState('forearm');
  const [widthCm, setWidthCm] = useState(10);
  const [overlap, setOverlap] = useState(12);
  const [showOriginal, setShowOriginal] = useState(false);
  const [working, setWorking] = useState(false);
  // A design from the library takes a moment to open.
  const [opening, setOpening] = useState(Boolean(params.design && getTattooById(params.design)));
  /** The stencil file already kept in "Yours": pressing Save again must not add a second copy. */
  const [savedUri, setSavedUri] = useState<string | null>(null);
  const run = useRef(0);

  // Opened from a flash design ("Edit lines"): start from that picture.
  const designParam = params.design;
  useEffect(() => {
    const design = designParam ? getTattooById(designParam) : undefined;
    if (!design) return;
    let alive = true;
    tattooFileUri(design)
      .then(async (uri) => {
        const px = await photoPixels(uri, WORK_PX);
        if (!alive) return;
        setSource({ name: design.name, kind: 'flash', uri });
        setMode('threshold');
        setPixels(px);
      })
      .catch((error: unknown) => showError('Could not open this design', error, 'Try again.'))
      .then(() => alive && setOpening(false));
    return () => {
      alive = false;
    };
  }, [designParam]);

  async function loadPhoto(uri: string, name: string, cut: boolean) {
    setWorking(true);
    try {
      let input = uri;
      if (cut) {
        if (!vision.isAvailable()) throw new Error('Background removal needs the latest Seznik A4 app.');
        input = (await vision.removeBackground(uri, { background: '#FFFFFF' })).uri;
      }
      const px = await photoPixels(input, WORK_PX);
      setSource({ name, kind: 'photo', uri });
      setPixels(px);
      setResult(null);
    } catch (error) {
      if (cut) setRemoveBg(false);
      setWorking(false);
      showError(cut ? 'Could not remove the background' : 'Could not open the picture', error, 'Try another picture.');
    }
  }

  async function choosePhoto(fromCamera: boolean) {
    try {
      const payload = await pickPhoto(fromCamera);
      if (!payload?.uri) return;
      setRemoveBg(false);
      setShowOriginal(false);
      await loadPhoto(payload.uri, payload.title, false);
    } catch (error) {
      showError('Could not open the photo', error, 'Try again.');
    }
  }

  async function chooseFile() {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'], copyToCacheDirectory: true });
      const asset = picked.canceled ? null : picked.assets[0];
      if (!asset) return;
      setRemoveBg(false);
      setShowOriginal(false);
      if (isSvgFile(asset.name, asset.mimeType)) {
        setWorking(true);
        const safe = sanitizeSvg(await readText(asset.uri));
        const px = svgPixels(safe.svg, safe.width, safe.height, WORK_PX);
        setSource({ name: asset.name, kind: 'svg', svg: safe });
        // Vector line art is already clean: a plain cut keeps it exactly.
        setMode('threshold');
        setPixels(px);
        setResult(null);
        return;
      }
      await loadPhoto(asset.uri, asset.name, false);
    } catch (error) {
      setWorking(false);
      showError('Could not open that file', error, 'Pick a PNG, JPG or SVG.');
    }
  }

  function toggleRemoveBg(next: boolean) {
    setRemoveBg(next);
    if (source?.kind === 'photo' && source.uri) void loadPhoto(source.uri, source.name, next);
  }

  // Remake the stencil whenever the picture or a line setting changes; only the latest run is shown.
  useEffect(() => {
    if (!pixels) return;
    const ticket = ++run.current;
    const timer = setTimeout(() => {
      setWorking(true);
      // Let the spinner draw before the maths holds the JS thread for a moment.
      setTimeout(() => {
        if (ticket !== run.current) return;
        try {
          const mask = trimToInk(makeStencilMask(pixels, { mode, detail, thickness, clean, threshold, invert }));
          const uri = maskToPngFile(mask);
          if (ticket === run.current) setResult({ uri, width: mask.width, height: mask.height, coverage: inkCoverage(mask) });
        } catch (error) {
          if (ticket === run.current) showError('Could not make the stencil', error, 'Try a smaller picture.');
        }
        if (ticket === run.current) setWorking(false);
      }, 30);
    }, 220);
    return () => clearTimeout(timer);
  }, [pixels, mode, detail, thickness, clean, threshold, invert]);

  const placement = placementById(placementId);
  const aspect = result ? result.height / result.width : 1;
  const widthMm = widthCm * 10;
  const heightMm = Math.round(widthMm * aspect);
  const oneSheet = fitsOneSheet(widthMm, heightMm);
  const plan = tilePlan(widthMm, heightMm, overlap);
  const paper = stencilPreset(preset);
  const hint = sizeHint(placement, widthCm);
  const heavy = result && result.coverage > 0.35;

  function printStencil() {
    if (!result || !source) return;
    try {
      const src = `data:image/png;base64,${new File(result.uri).base64Sync()}`;
      const html = stencilPrintHtml({
        src,
        widthMm,
        heightMm,
        name: source.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'Stencil',
        placement: placement?.label,
        label: true,
        scaleBar: true,
        overlapMm: overlap,
      });
      openPreview({
        title: `Stencil · ${sizeLabel(widthMm, heightMm)}`,
        kind: 'tattoo',
        html,
        mirroredDefault: mirror,
        pageCount: oneSheet ? 1 : plan.sheets,
        // Tattoo paper mode, the chosen heat, and mirror exactly as set here (the printer flips it, once).
        preset: { paper: 'tattoo', mirrored: mirror, quality: 'best', content: 'text', heat: paper.density },
      });
    } catch (error) {
      showError('Could not prepare the print', error, 'Try again.');
    }
  }

  async function saveDesign() {
    if (!result || !source) return;
    if (savedUri === result.uri) {
      toast({ message: 'Already in your designs', tone: 'info' });
      return;
    }
    setSavedUri(result.uri);
    try {
      const id = `custom-${Date.now()}`;
      const uri = keepFile(result.uri, id);
      const base = source.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 28) || 'Stencil';
      await saveCustomTattoo({ id, name: `${base} stencil`, uri, createdAt: Date.now() });
      toast({ message: 'Saved to your designs', tone: 'success', action: { label: 'Open', onPress: () => router.push(`/tattoo/${id}` as Href) } });
    } catch (error) {
      setSavedUri(null);
      showError('Could not save the stencil', error, 'Try again.');
    }
  }

  const footer = source ? (
    <View style={styles.footer}>
      <PrimaryButton label="Save" icon="heart" variant="secondary" compact disabled={!result || working} onPress={() => void saveDesign()} style={styles.saveButton} />
      <PrimaryButton
        compact
        label={oneSheet ? 'Print stencil' : `Print ${plan.sheets} sheets`}
        icon="print"
        disabled={!result || working}
        onPress={printStencil}
        style={styles.flex}
      />
    </View>
  ) : null;

  // Preview sheet: the design at true proportion on A4 (8 mm margins), or the first tile's share of it.
  const pxPerMm = SHEET_PX / 210;
  const drawW = Math.min(widthMm, 194) * pxPerMm;
  const drawH = Math.min(heightMm, 270) * pxPerMm;

  return (
    <Screen title="Stencil maker" eyebrow="Tattoo studio" tabBar={false} backdrop="flat" footer={footer}>
      {!source ? (
        <Animated.View entering={FadeIn.duration(260)} style={styles.gap}>
          <InkHero
            eyebrow="Stencil maker"
            title="Any picture, ready to transfer"
            body="A client's reference photo, your sketch on paper or an SVG. Clean lines, true size in cm, mirrored for stencil paper."
            right={<NeedleArt size={96} />}
          />
          <View style={styles.pickGrid}>
            <PickTile icon="images" title="Photo" hint="From your gallery" onPress={() => void choosePhoto(false)} />
            <PickTile icon="camera" title="Camera" hint="Shoot a sketch" onPress={() => void choosePhoto(true)} />
            <PickTile icon="shapes" title="SVG or file" hint="Vector line art, PNG" onPress={() => void chooseFile()} />
          </View>
          <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
            Everything runs on your phone. Nothing is uploaded.
          </ThemedText>
          {working || opening ? <ActivityIndicator color={Colors.light.primaryInk} /> : null}
        </Animated.View>
      ) : (
        <>
          <View style={styles.stage}>
            <View style={styles.stageInner}>
              {showOriginal && source.uri ? (
                <Image source={{ uri: source.uri }} style={styles.image} contentFit="contain" />
              ) : result ? (
                <Animated.View key={result.uri} entering={FadeIn.duration(160)} style={styles.image}>
                  <Image source={{ uri: result.uri }} style={[styles.image, mirror && styles.flip]} contentFit="contain" />
                </Animated.View>
              ) : null}
              {working ? (
                <View style={styles.working}>
                  <ActivityIndicator color={Ink.green} />
                  <ThemedText type="caption" style={{ color: Ink.text }}>
                    Drawing lines…
                  </ThemedText>
                </View>
              ) : null}
              {mirror && !showOriginal ? (
                <View style={styles.badge}>
                  <AppIcon name="swap-horizontal" size={14} color={Ink.text} />
                  <ThemedText type="caption" style={{ color: Ink.text }}>
                    Mirrored for transfer
                  </ThemedText>
                </View>
              ) : null}
            </View>
            <View style={styles.stageRow}>
              {source.uri ? (
                <StageButton icon={showOriginal ? 'brush' : 'image'} label={showOriginal ? 'Stencil' : 'Original'} onPress={() => setShowOriginal((value) => !value)} />
              ) : null}
              <StageButton icon="swap-horizontal" label="Other file" onPress={() => void chooseFile()} />
              <StageButton icon="camera" label="Camera" onPress={() => void choosePhoto(true)} />
            </View>
            {result ? (
              <ThemedText type="caption" style={styles.stageNote}>
                {sizeLabel(widthMm, heightMm)} · ink {Math.round(result.coverage * 100)}%{heavy ? ' · very dark: try Outline or thinner lines so the stencil does not smudge' : ''}
              </ThemedText>
            ) : null}
          </View>

          <View style={controlStyles.card}>
            <SettingGroup title="Lines">
              <Segmented
                options={[
                  { value: 'lines', label: 'Linework', hint: 'Sketch' },
                  { value: 'outline', label: 'Outline', hint: 'Edges' },
                  { value: 'solid', label: 'Blackwork', hint: 'Solid' },
                  { value: 'threshold', label: 'Clean cut', hint: 'Line art' },
                ]}
                value={mode}
                onChange={setMode}
                columns={2}
              />
            </SettingGroup>
            <SettingGroup
              title="Ink level"
              note={mode === 'threshold' ? 'Higher turns more greys into ink. 50 suits clean line art.' : '50 is automatic. Higher keeps more ink, lower only the strongest lines.'}>
              <Stepper label="Ink level" value={threshold} min={0} max={100} step={5} onChange={setThreshold} />
            </SettingGroup>
            {mode !== 'threshold' ? (
              <SettingGroup title="Detail" note="Lower keeps only the main lines. Higher keeps hair, texture and shading lines.">
                <Stepper label="Detail" value={detail} min={1} max={5} onChange={setDetail} />
              </SettingGroup>
            ) : null}
            <SettingGroup title="Line thickness" note="Fine-line work: 1. Most stencils: 2. Bold traditional: 3 or more.">
              <Stepper label="Thickness" value={thickness} min={1} max={5} onChange={setThickness} />
            </SettingGroup>
            {source.kind === 'photo' ? (
              <ToggleRow title="Remove background" hint="Keeps only the person or object" icon="cut" value={removeBg} onChange={toggleRemoveBg} />
            ) : null}
            <ToggleRow title="Clean up specks" hint="Removes tiny dots and noise" icon="sparkles" value={clean} onChange={setClean} />
            <ToggleRow title="Swap black and white" hint="For designs drawn white on black" icon="contrast" value={invert} onChange={setInvert} />
          </View>

          <View style={controlStyles.card}>
            <SettingGroup title="Placement" note={placement?.note}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={cardBleed.row} contentContainerStyle={styles.chips}>
                {PLACEMENTS.map((item) => (
                  <InkChip
                    key={item.id}
                    label={item.label}
                    hint={`${item.min}–${item.max} cm`}
                    selected={placementId === item.id}
                    onPress={() => {
                      setPlacementId(item.id);
                      setWidthCm(item.cm);
                    }}
                  />
                ))}
              </ScrollView>
            </SettingGroup>
            <SettingGroup title="Width on skin" note={`${sizeLabel(widthMm, heightMm)}${hint ? ` · ${hint}` : ''}`}>
              <Stepper label="Centimetres wide" value={widthCm} min={1} max={45} step={0.5} onChange={setWidthCm} />
            </SettingGroup>
            {!oneSheet ? (
              <Animated.View entering={FadeInDown.duration(200)}>
                <SettingGroup title={`Split across ${plan.sheets} sheets (${plan.cols} × ${plan.rows})`} note="Each sheet overlaps the next. Line up the + crosses on the shaded edges when you place the pieces.">
                  <Segmented
                    options={[
                      { value: '8', label: '8 mm' },
                      { value: '12', label: '12 mm', hint: 'Overlap' },
                      { value: '20', label: '20 mm' },
                    ]}
                    value={String(overlap)}
                    onChange={(value) => setOverlap(Number(value))}
                  />
                </SettingGroup>
              </Animated.View>
            ) : null}
          </View>

          <View style={styles.sheetCard}>
            <ThemedText type="label" themeColor="textSecondary" style={styles.center}>
              {oneSheet ? 'True size on A4' : `Sheet A1 of ${plan.sheets}, true size`}
            </ThemedText>
            <View style={[styles.sheet, { width: SHEET_PX, height: SHEET_PX * (297 / 210) }]}>
              <View style={[styles.margin, { padding: 8 * pxPerMm }]}>
                {result ? (
                  <View style={{ width: drawW, height: drawH, overflow: 'hidden' }}>
                    <Image
                      source={{ uri: result.uri }}
                      style={[{ width: widthMm * pxPerMm, height: heightMm * pxPerMm }, mirror && styles.flip]}
                      contentFit="fill"
                    />
                  </View>
                ) : null}
              </View>
              <View style={[styles.scaleBar, { width: 50 * pxPerMm, left: 8 * pxPerMm, bottom: 8 * pxPerMm }]} />
            </View>
            <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
              The black bar prints 5 cm long: check it with a ruler before you transfer.
            </ThemedText>
          </View>

          <View style={controlStyles.card}>
            <SettingGroup title="Stencil paper heat" note={`${paper.hint} Heat ${paper.density} of 15.`}>
              <Segmented options={STENCIL_PAPER_PRESETS.map((item) => ({ value: item.id, label: item.label }))} value={preset} onChange={setPreset} />
            </SettingGroup>
            <ToggleRow title="Mirror for transfer" hint={MIRROR_EXPLAINER} icon="swap-horizontal" value={mirror} onChange={setMirror} />
            <AnimatedPressable accessibilityLabel="Stencil paper settings and test strip" onPress={() => router.push('/tattoo/paper' as Href)} style={styles.link}>
              <AppIcon name="flask" size={20} color={Colors.light.primaryInk} />
              <ThemedText type="smallBold" themeColor="primaryInk" style={styles.flex}>
                New paper? Print a test strip first
              </ThemedText>
              <AppIcon name="chevron-forward" size={18} color={Colors.light.textSecondary} />
            </AnimatedPressable>
          </View>
        </>
      )}
    </Screen>
  );
}

function PickTile({ icon, title, hint, onPress }: { icon: 'images' | 'camera' | 'shapes'; title: string; hint: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={`${title}. ${hint}`} onPress={onPress} style={styles.pickTile}>
      <View style={styles.pickIcon}>
        <AppIcon name={icon} size={26} color={Ink.purple} accent={Ink.purple} />
      </View>
      <ThemedText type="smallBold" style={{ color: Ink.text }}>
        {title}
      </ThemedText>
      <ThemedText type="caption" style={{ color: Ink.sub }}>
        {hint}
      </ThemedText>
    </AnimatedPressable>
  );
}

function StageButton({ icon, label, onPress }: { icon: 'brush' | 'image' | 'swap-horizontal' | 'camera'; label: string; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={label} onPress={onPress} style={styles.stageButton}>
      <AppIcon name={icon} size={18} color={Ink.text} />
      <ThemedText type="smallBold" style={{ color: Ink.text }}>
        {label}
      </ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    gap: { gap: Spacing.three },
    flex: { flex: 1 },
    center: { textAlign: 'center' },
    pickGrid: { flexDirection: 'row', gap: Spacing.two },
    pickTile: {
      flex: 1,
      minHeight: 120,
      borderRadius: 22,
      backgroundColor: Ink.card,
      borderWidth: 1,
      borderColor: Ink.line,
      padding: Spacing.three,
      gap: 4,
    },
    pickIcon: {
      width: 46,
      height: 46,
      borderRadius: 16,
      backgroundColor: Ink.purpleSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 6,
    },
    stage: {
      borderRadius: 28,
      backgroundColor: Ink.bg,
      padding: Spacing.three,
      gap: Spacing.two,
    },
    stageInner: {
      aspectRatio: 1,
      borderRadius: 20,
      backgroundColor: '#FFFFFF',
      overflow: 'hidden',
    },
    image: { width: '100%', height: '100%' },
    flip: { transform: [{ scaleX: -1 }] },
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
      backgroundColor: 'rgba(14,15,18,0.88)',
    },
    badge: {
      position: 'absolute',
      left: 12,
      bottom: 12,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 12,
      backgroundColor: 'rgba(14,15,18,0.82)',
    },
    stageRow: { flexDirection: 'row', gap: Spacing.two },
    stageButton: {
      flex: 1,
      minHeight: 44,
      borderRadius: 14,
      backgroundColor: Ink.raised,
      borderWidth: 1,
      borderColor: Ink.line,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    stageNote: { color: Ink.sub, textAlign: 'center' },
    chips: { gap: 8, ...cardBleed.content },
    sheetCard: { gap: 10, paddingVertical: Spacing.two, alignItems: 'center' },
    sheet: {
      backgroundColor: '#FFFFFF',
      borderRadius: 4,
      boxShadow: '0 14px 30px rgba(0, 0, 0, 0.18)',
    },
    margin: { flex: 1, alignItems: 'center' },
    scaleBar: { position: 'absolute', height: 3, backgroundColor: '#000' },
    link: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    footer: { flexDirection: 'row', gap: Spacing.two },
    saveButton: { minWidth: 110 },
  })
);
