import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useThermalNotice } from '@/components/thermal-notice';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { pickPhotos } from '@/lib/printables/image-data';
import { formatCm, posterSourceWidthMm, SHEET_CONTENT_H_MM, SHEET_W_MM, sheetName, type PosterSize } from '@/lib/printables/poster';
import { loadPrintSettings, nativePrintOptions, type PrintSettings } from '@/lib/printer/settings';
import { usePrinterStatus } from '@/lib/printer/use-printer';
import { saveJob } from '@/lib/storage/jobs';
import {
  addPrintProgressListener,
  isPrintStopped,
  isThermalPrinterAvailable,
  thermalPrinter,
  unavailableMessage,
  type DocumentInfo,
  type PlanLayout,
  type PlanSpec,
  type PreviewImage,
} from 'thermal-printer';

type Source = { uri: string; name: string; isPdf: boolean };

export default function PosterScreen() {
  const available = isThermalPrinterAvailable();
  const status = usePrinterStatus();
  const notice = useThermalNotice();
  const [source, setSource] = useState<Source | null>(null);
  const [info, setInfo] = useState<DocumentInfo | null>(null);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState<PosterSize>('2');
  const [widthCm, setWidthCm] = useState('60');
  const [overlap, setOverlap] = useState<'5' | '10' | '15'>('10');
  const [rotate, setRotate] = useState(false);
  const [layout, setLayout] = useState<PlanLayout | null>(null);
  const [thumb, setThumb] = useState<PreviewImage | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [sheetPreview, setSheetPreview] = useState<PreviewImage | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [printing, setPrinting] = useState<{ page: number; total: number; waiting?: boolean } | null>(null);
  const [settings, setSettings] = useState<PrintSettings | null>(null);

  useEffect(() => {
    const subscription = addPrintProgressListener((progress) =>
      setPrinting(progress.done ? null : { page: progress.page, total: progress.total, waiting: progress.waiting })
    );
    return () => subscription.remove();
  }, []);

  const cm = Math.min(300, Math.max(10, Number(widthCm.replace(',', '.')) || 0));
  const sourceWidthMm = info
    ? posterSourceWidthMm({ width: info.width, height: info.height, size, widthCm: cm, rotate, overlapMm: Number(overlap) })
    : 0;
  const title = source ? source.name.replace(/\.[^.]+$/, '') || 'Poster' : 'Poster';
  const spec: PlanSpec | null =
    source && info && sourceWidthMm > 0
      ? { page: page - 1, mode: 'tile', sourceWidthMm, overlapMm: Number(overlap), scale: 0, title, rotate, north: false }
      : null;
  const specKey = spec ? JSON.stringify(spec) : '';

  useEffect(() => {
    if (!source || !available) return;
    let cancelled = false;
    thermalPrinter
      .getDocumentInfo(source.uri, page - 1)
      .then((next) => {
        if (!cancelled) setInfo(next);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // Back to the pickers: this file can never finish "Reading…".
        setSource(null);
        showError('Could not open this file', error, 'Try another picture.');
      });
    return () => {
      cancelled = true;
    };
  }, [available, page, source]);

  // Sheet grid and the whole-picture thumbnail.
  useEffect(() => {
    if (!source || !spec || !settings) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      Promise.all([
        thermalPrinter.getPlanLayout(source.uri, spec),
        thermalPrinter.renderPreview(source.uri, page - 1, nativePrintOptions({ ...settings, orientation: rotate ? 'landscape' : 'portrait', mirrored: false })),
      ])
        .then(([nextLayout, image]) => {
          if (cancelled) return;
          setLayout(nextLayout);
          setThumb(image);
          setSheetIndex((index) => Math.min(index, nextLayout.sheets - 1));
        })
        .catch((error: unknown) => {
          if (!cancelled) showError('Could not lay out the poster', error, 'Try again.');
        })
        .finally(() => {
          if (!cancelled) setLoadedKey(specKey);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey, settings]);

  // The selected sheet exactly as it will print.
  useEffect(() => {
    if (!source || !spec || !layout || !settings) return;
    let cancelled = false;
    thermalPrinter
      .renderPlanSheet(source.uri, spec, Math.min(sheetIndex, layout.sheets - 1), nativePrintOptions(settings))
      .then((image) => {
        if (!cancelled) setSheetPreview(image);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey, layout, sheetIndex, settings]);

  async function pickFile() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
      const asset = result.canceled ? null : result.assets[0];
      if (!asset) return;
      const isPdf = asset.mimeType === 'application/pdf' || asset.name.toLowerCase().endsWith('.pdf');
      choose({ uri: asset.uri, name: asset.name, isPdf });
    } catch (error) {
      showError('Could not open this file', error, 'Try another file.');
    }
  }

  async function pickImage(camera: boolean) {
    try {
      const [photo] = await pickPhotos({ camera });
      if (photo) choose({ uri: photo.uri, name: camera ? 'Poster photo' : photo.name, isPdf: false });
    } catch (error) {
      showError(camera ? 'Could not open the camera' : 'Could not open this photo', error, 'Try again.');
    }
  }

  function choose(next: Source) {
    if (!available) {
      Alert.alert('Install the app build', unavailableMessage());
      return;
    }
    setSource(next);
    setInfo(null);
    setPage(1);
    setRotate(false);
    setSheetIndex(0);
    setLayout(null);
    setThumb(null);
    setSheetPreview(null);
    setSettings(null);
    void loadPrintSettings(next.isPdf ? 'document' : 'photo', next.isPdf ? { quality: 'best' } : { quality: 'best', content: 'photo' }).then(setSettings);
  }

  async function printPoster() {
    if (!source || !spec || !settings || printing) return;
    if (!status.connected) {
      router.push('/connect' as Href);
      return;
    }
    const total = layout?.sheets ?? 1;
    // Only the general first-print notice can show here: posters are not official papers.
    if (!(await notice.ask(null))) return;
    setPrinting({ page: 0, total });
    try {
      await thermalPrinter.printPlan(source.uri, spec, nativePrintOptions(settings));
      await saveJob({
        id: `poster-${Date.now()}`,
        title: spec.title,
        kind: source.isPdf ? 'document' : 'image',
        uriOrHtml: source.uri,
        copies: 1,
        orientation: rotate ? 'landscape' : 'portrait',
        createdAt: Date.now(),
        status: 'sent',
        // It has printed: a history that cannot be written must not say it failed.
      }).catch(() => undefined);
      Alert.alert(
        'Poster printed',
        total === 1
          ? 'It fits on one sheet, so there is nothing to glue.'
          : `Lay out the ${total} sheets by their names (A1, A2…). Glue each sheet over the next one, lining up the dashed lines.`
      );
    } catch (error) {
      if (!isPrintStopped(error)) showError('Could not print', error, 'Try again.');
    }
    setPrinting(null);
  }

  const loading = Boolean(specKey) && loadedKey !== specKey;
  const sheets = layout?.sheets ?? 0;
  const footer = source ? (
    <>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
        {layout
          ? `${sheets} A4 ${sheets === 1 ? 'sheet' : 'sheets'} (${layout.cols} across × ${layout.rows} down) · poster about ${formatCm(layout.planWidthMm)} × ${formatCm(layout.planHeightMm)}`
          : 'Working out the sheets…'}
      </ThemedText>
      <PrimaryButton
        label={
          printing
            ? printing.waiting
              ? `Put in A4 sheet ${printing.page} of ${printing.total}`
              : printing.page > 0
              ? `Printing sheet ${printing.page} of ${printing.total}…`
              : 'Getting ready…'
            : status.connected
              ? `Print ${sheets || ''} ${sheets === 1 ? 'sheet' : 'sheets'}`.replace('  ', ' ')
              : 'Connect printer to print'
        }
        icon={status.connected ? 'print' : 'bluetooth'}
        live={Boolean(printing)}
        disabled={!layout || loading || Boolean(printing)}
        onPress={() => void printPoster()}
      />
      {printing?.waiting ? <PrimaryButton label="Stop printing" variant="secondary" compact onPress={() => void thermalPrinter.cancelPrint()} /> : null}
    </>
  ) : undefined;

  return (
    <Screen title="Poster" eyebrow="Big prints" subtitle="Print one picture large across several A4 sheets, then glue them together." tabBar={false} backdrop="quiet" footer={footer}>
      {notice.element}
      {!source ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.pickers}>
          <PickTile icon="image" title="Pick a photo" hint="From your gallery" onPress={() => void pickImage(false)} />
          <PickTile icon="camera" title="Take a photo" hint="Shoot it straight on" onPress={() => void pickImage(true)} />
          <PickTile icon="document-text" title="PDF page" hint="A page from a PDF, or an image file" onPress={() => void pickFile()} />
        </Animated.View>
      ) : (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          <View style={controlStyles.card}>
            <View style={styles.fileRow}>
              <AppIcon name={source.isPdf ? 'document-text' : 'image'} size={26} color={Colors.light.text} />
              <View style={styles.flex}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {source.name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {layout ? `Poster about ${formatCm(layout.planWidthMm)} wide × ${formatCm(layout.planHeightMm)} tall` : 'Reading…'}
                </ThemedText>
              </View>
              <AnimatedPressable accessibilityLabel="Change picture" onPress={() => setSource(null)} style={styles.change}>
                <ThemedText type="smallBold" themeColor="primaryDark">
                  Change
                </ThemedText>
              </AnimatedPressable>
            </View>
          </View>

          <View style={styles.planCard}>
            <View style={styles.planHead}>
              <ThemedText type="label" themeColor="textSecondary">
                Tap a sheet to check it
              </ThemedText>
              {loading ? <ActivityIndicator size="small" color={Colors.light.primaryInk} /> : null}
            </View>
            {thumb && layout ? (
              <TileMap thumb={thumb} layout={layout} overlapMm={Number(overlap)} selected={sheetIndex} onSelect={setSheetIndex} />
            ) : (
              <View style={styles.mapLoading}>
                <ActivityIndicator color={Colors.light.primaryInk} />
              </View>
            )}
            {sheetPreview && layout ? (
              <Animated.View key={sheetPreview.uri} entering={FadeIn.duration(Motion.enterMs)} style={styles.sheetWrap}>
                <Image source={{ uri: sheetPreview.uri }} style={[styles.sheet, { aspectRatio: sheetPreview.width / sheetPreview.height }]} contentFit="contain" />
                <ThemedText type="smallBold" style={styles.center}>
                  Sheet {sheetName(Math.min(sheetIndex, layout.sheets - 1), layout.cols)} of {layout.sheets}
                </ThemedText>
              </Animated.View>
            ) : null}
          </View>

          <View style={controlStyles.card}>
            <SettingGroup title="Poster size" note={size === 'cm' ? 'Height follows the picture’s shape.' : 'Sheets across × down, at most.'}>
              <Segmented
                columns={2}
                options={[
                  { value: '2' as PosterSize, label: '2 × 2 sheets', hint: 'About A2' },
                  { value: '3' as PosterSize, label: '3 × 3 sheets', hint: 'About A1' },
                  { value: '4' as PosterSize, label: '4 × 4 sheets', hint: 'About A0' },
                  { value: 'cm' as PosterSize, label: 'Set the width', hint: 'In cm' },
                ]}
                value={size}
                onChange={setSize}
              />
            </SettingGroup>
            {size === 'cm' ? (
              <View style={styles.inline}>
                <TextInput
                  value={widthCm}
                  onChangeText={(text) => setWidthCm(text.replace(/[^0-9.,]/g, ''))}
                  keyboardType="decimal-pad"
                  accessibilityLabel="Poster width in centimetres"
                  maxLength={5}
                  style={[controlStyles.input, styles.flex]}
                />
                <ThemedText type="smallBold">cm wide</ThemedText>
              </View>
            ) : null}
            <ToggleRow title="Turn sideways" hint="Print the picture on its side" icon="refresh" value={rotate} onChange={setRotate} />
            <SettingGroup title="Glue edge" note="Each sheet overlaps the next by this much, marked with a dashed line.">
              <Segmented
                options={[
                  { value: '5', label: '5 mm' },
                  { value: '10', label: '10 mm' },
                  { value: '15', label: '15 mm' },
                ]}
                value={overlap}
                onChange={setOverlap}
              />
            </SettingGroup>
            {info && info.pageCount > 1 ? (
              <View style={styles.inline}>
                <View style={styles.flex}>
                  <ThemedText type="smallBold">Page</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    of {info.pageCount}
                  </ThemedText>
                </View>
                <Stepper label="Page" value={page} max={info.pageCount} onChange={setPage} />
              </View>
            ) : null}
          </View>
        </Animated.View>
      )}
    </Screen>
  );
}

function PickTile({ icon, title, hint, onPress }: { icon: AppIconName; title: string; hint: string; onPress: () => void }) {
  return (
    <AnimatedPressable onPress={onPress} style={styles.pick}>
      <View style={styles.pickIcon}>
        <AppIcon name={icon} size={30} color={Colors.light.text} />
      </View>
      <View style={styles.flex}>
        <ThemedText type="subheading">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {hint}
        </ThemedText>
      </View>
      <AppIcon name="chevron-forward" size={20} color={Colors.light.textSecondary} />
    </AnimatedPressable>
  );
}

/** The whole picture with its sheet grid on top. */
function TileMap({
  thumb,
  layout,
  overlapMm,
  selected,
  onSelect,
}: {
  thumb: PreviewImage;
  layout: PlanLayout;
  overlapMm: number;
  selected: number;
  onSelect: (index: number) => void;
}) {
  const stepW = SHEET_W_MM - overlapMm;
  const stepH = SHEET_CONTENT_H_MM - overlapMm;
  const totalW = Math.max(layout.planWidthMm, (layout.cols - 1) * stepW + SHEET_W_MM);
  const totalH = Math.max(layout.planHeightMm, (layout.rows - 1) * stepH + SHEET_CONTENT_H_MM);
  return (
    <View style={[styles.map, { aspectRatio: totalW / totalH }]}>
      <Image
        source={{ uri: thumb.uri }}
        style={{ position: 'absolute', left: 0, top: 0, width: `${(layout.planWidthMm / totalW) * 100}%`, height: `${(layout.planHeightMm / totalH) * 100}%` }}
        contentFit="fill"
      />
      {Array.from({ length: layout.sheets }, (_, index) => {
        const row = Math.floor(index / layout.cols);
        const col = index % layout.cols;
        const isSelected = index === selected;
        return (
          <Pressable
            key={index}
            accessibilityLabel={`Sheet ${sheetName(index, layout.cols)}`}
            onPress={() => onSelect(index)}
            style={[
              styles.cell,
              {
                left: `${((col * stepW) / totalW) * 100}%`,
                top: `${((row * stepH) / totalH) * 100}%`,
                width: `${(SHEET_W_MM / totalW) * 100}%`,
                height: `${(SHEET_CONTENT_H_MM / totalH) * 100}%`,
              },
              isSelected && styles.cellOn,
            ]}>
            <ThemedText type="caption" style={[styles.cellLabel, isSelected && styles.cellLabelOn]}>
              {sheetName(index, layout.cols)}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  pickers: {
    gap: Spacing.two,
  },
  stack: {
    gap: Spacing.three,
  },
  pick: {
    minHeight: 84,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    boxShadow: Glass.shadow,
  },
  pickIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  change: {
    minHeight: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  planCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    padding: Spacing.three,
    gap: 14,
    boxShadow: Glass.shadow,
  },
  planHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 24,
  },
  mapLoading: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  map: {
    width: '100%',
    maxHeight: 420,
    alignSelf: 'center',
    backgroundColor: Colors.light.background,
    borderRadius: 6,
    overflow: 'hidden',
  },
  cell: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 132, 59, 0.7)',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    padding: 3,
  },
  cellOn: {
    backgroundColor: 'rgba(0, 180, 81, 0.18)',
    borderColor: Colors.light.primaryInk,
    borderWidth: 2.5,
  },
  cellLabel: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 4,
    borderRadius: 4,
    overflow: 'hidden',
    color: Colors.light.text,
  },
  cellLabelOn: {
    backgroundColor: Colors.light.primaryInk,
    color: Colors.light.white,
  },
  sheetWrap: {
    gap: 8,
    alignItems: 'center',
  },
  sheet: {
    width: '70%',
    maxWidth: 300,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.light.border,
    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.12)',
    backgroundColor: Colors.light.paper,
  },
  center: {
    textAlign: 'center',
  },
})
);
