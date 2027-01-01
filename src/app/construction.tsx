import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Alert, showError } from '@/lib/dialog';
import { askPaperEdge } from '@/lib/printer/paper-edge';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { FormActionBar } from '@/components/form/form-actions';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useThermalNotice } from '@/components/thermal-notice';
import { StoryIcon } from '@/components/story-icon';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { pickPhoto } from '@/lib/documents/pick';
import { loadPrintSettings, nativePrintOptions, type PrintSettings } from '@/lib/printer/settings';
import { usePrinterStatus } from '@/lib/printer/use-printer';
import { saveJob } from '@/lib/storage/jobs';
import {
  addPrintProgressListener,
  isPaperEdgeMissing,
  isPrintStopped,
  isThermalPrinterAvailable,
  thermalPrinter,
  unavailableMessage,
  type DocumentInfo,
  type PlanLayout,
  type PlanSpec,
  type PreviewImage,
} from 'thermal-printer';

type Source = { uri: string; name: string };
type SheetSize = 'own' | 'A0' | 'A1' | 'A2' | 'A3' | 'A4';

/** ISO sheet sizes, short × long side in mm. */
const SHEETS: Record<Exclude<SheetSize, 'own'>, [number, number]> = {
  A0: [841, 1189],
  A1: [594, 841],
  A2: [420, 594],
  A3: [297, 420],
  A4: [210, 297],
};

const SCALES = [
  { value: '50', label: '1:50' },
  { value: '100', label: '1:100' },
  { value: '200', label: '1:200' },
  { value: '500', label: '1:500' },
  { value: '0', label: 'Unknown' },
] as const;

export default function ConstructionScreen() {
  const available = isThermalPrinterAvailable();
  const status = usePrinterStatus();
  const notice = useThermalNotice();
  const [source, setSource] = useState<Source | null>(null);
  const [info, setInfo] = useState<DocumentInfo | null>(null);
  const [mode, setMode] = useState<'tile' | 'fit'>('tile');
  const [sheet, setSheet] = useState<SheetSize>('A1');
  const [scale, setScale] = useState<(typeof SCALES)[number]['value']>('100');
  const [page, setPage] = useState(1);
  const [rotate, setRotate] = useState(false);
  const [overlap, setOverlap] = useState<'5' | '10' | '15'>('10');
  const [north, setNorth] = useState(true);
  const [title, setTitle] = useState('');
  const [layout, setLayout] = useState<PlanLayout | null>(null);
  const [thumb, setThumb] = useState<PreviewImage | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [sheetPreview, setSheetPreview] = useState<PreviewImage | null>(null);
  const [loadedKey, setLoadedKey] = useState('');
  const [printing, setPrinting] = useState<{ page: number; total: number; waiting?: boolean } | null>(null);
  const [settings, setSettings] = useState<PrintSettings | null>(null);

  useEffect(() => {
    void loadPrintSettings('document', { quality: 'best', content: 'text' }).then(setSettings);
    const subscription = addPrintProgressListener((progress) =>
      setPrinting(progress.done ? null : { page: progress.page, total: progress.total, waiting: progress.waiting })
    );
    return () => subscription.remove();
  }, []);

  // The drawing's real width, in its own orientation.
  const sourceWidthMm = useMemo(() => {
    if (!info) return 0;
    if (sheet === 'own') return info.widthMm ?? 0;
    const [short, long] = SHEETS[sheet];
    return info.width >= info.height ? long : short;
  }, [info, sheet]);

  const spec: PlanSpec | null = source
    ? {
        page: page - 1,
        mode,
        sourceWidthMm,
        overlapMm: Number(overlap),
        scale: Number(scale),
        title: title.trim() || source.name.replace(/\.[^.]+$/, ''),
        rotate,
        north,
      }
    : null;
  const sizedFor = useRef<string | null>(null);
  const specKey = spec ? JSON.stringify(spec) : '';

  useEffect(() => {
    if (!source || !available) return;
    let cancelled = false;
    thermalPrinter
      .getDocumentInfo(source.uri, page - 1)
      .then((next) => {
        if (cancelled) return;
        setInfo(next);
        // A PDF page bigger than A4 carries the drawing's real paper size; an A4 page is usually a shrunk copy.
        const longMm = next.widthMm ? (next.widthMm * Math.max(next.width, next.height)) / next.width : 0;
        // Only when the file opens: turning its pages must not undo the size that was chosen.
        if (next.kind === 'pdf' && longMm > 300 && sizedFor.current !== source.uri) setSheet('own');
        sizedFor.current = source.uri;
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        // Back to the pickers: this file can never finish "Reading…".
        setSource(null);
        showError('Could not open the plan', error, 'Try another file.');
      });
    return () => {
      cancelled = true;
    };
  }, [available, page, source]);

  useEffect(() => {
    if (!source || !spec || !info || !settings) return;
    let cancelled = false;
    const options = nativePrintOptions({ ...settings, orientation: rotate ? 'landscape' : 'portrait', mirrored: false });
    Promise.all([
      thermalPrinter.getPlanLayout(source.uri, spec),
      thermalPrinter.renderPreview(source.uri, page - 1, options),
    ])
      .then(([nextLayout, image]) => {
        if (cancelled) return;
        setLayout(nextLayout);
        setThumb(image);
        setSheetIndex((index) => Math.min(index, nextLayout.sheets - 1));
      })
      .catch((error: unknown) => {
        if (!cancelled) showError('Could not lay out the plan', error, 'Try again.');
      })
      .finally(() => {
        if (!cancelled) setLoadedKey(specKey);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey, info, settings]);

  useEffect(() => {
    if (!source || !spec || !layout || !settings) return;
    let cancelled = false;
    thermalPrinter
      .renderPlanSheet(source.uri, spec, mode === 'fit' ? 0 : sheetIndex, nativePrintOptions(settings))
      .then((image) => {
        if (!cancelled) setSheetPreview(image);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [specKey, layout, sheetIndex, settings]);

  async function pickPdf() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
      if (result.canceled || !result.assets[0]) return;
      choose({ uri: result.assets[0].uri, name: result.assets[0].name });
    } catch (error) {
      showError('Could not open this file', error, 'Try another file.');
    }
  }

  async function pickImage(camera: boolean) {
    try {
      const photo = await pickPhoto(camera);
      if (photo?.uri) choose({ uri: photo.uri, name: camera ? 'Site photo' : photo.title });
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
    // The last file's size and "As in PDF" do not belong to this one.
    setInfo(null);
    setSheet('A1');
    setPage(1);
    setRotate(false);
    setSheetIndex(0);
    setLayout(null);
    setThumb(null);
    setSheetPreview(null);
  }

  async function printPlan() {
    if (!source || !spec || !settings || printing) return;
    if (!status.connected) {
      router.push('/connect' as Href);
      return;
    }
    const total = mode === 'fit' ? 1 : layout?.sheets ?? 1;
    // Site plans often go to the municipality: say once that thermal prints fade.
    if (!(await notice.ask('government'))) return;
    setPrinting({ page: 0, total });
    try {
      await thermalPrinter.printPlan(source.uri, spec, nativePrintOptions(settings));
      await saveJob({
        id: `plan-${Date.now()}`,
        title: spec.title,
        kind: 'document',
        uriOrHtml: source.uri,
        copies: 1,
        orientation: rotate ? 'landscape' : 'portrait',
        createdAt: Date.now(),
        status: 'sent',
        // It has printed: a history that cannot be written must not say it failed.
      }).catch(() => undefined);
      Alert.alert(
        'Plan printed',
        mode === 'fit' ? 'Your plan is on one A4 sheet.' : `Lay out the ${total} sheets by their names (A1, A2…). Overlap each edge on the dashed line, then tape.`
      );
    } catch (error) {
      if (isPaperEdgeMissing(error)) askPaperEdge('The sheet is out');
      else if (!isPrintStopped(error)) showError('Could not print', error, 'Try again.');
    }
    setPrinting(null);
  }

  const loading = Boolean(specKey) && loadedKey !== specKey;
  const sheets = mode === 'fit' ? 1 : layout?.sheets ?? 0;
  const footer = source ? (
    <FormActionBar
      summary={
        printing
          ? undefined
          : layout
            ? { label: mode === 'fit' ? 'On 1 A4 sheet' : `${layout.cols} across × ${layout.rows} down`, value: mode === 'fit' ? scaleSummary(layout, Number(scale)) : `${sheets} A4 ${sheets === 1 ? 'sheet' : 'sheets'}` }
            : { label: 'Please wait', value: 'Counting sheets…' }
      }
      extra={printing?.waiting ? <PrimaryButton label="Stop" variant="secondary" onPress={() => void thermalPrinter.cancelPrint()} /> : null}
      primary={{
        label: printing
          ? printing.waiting
            ? `Put in sheet ${printing.page} of ${printing.total}`
            : printing.page > 0
              ? `Printing sheet ${printing.page} of ${printing.total}…`
              : 'Getting ready…'
          : status.connected
            ? mode === 'fit' ? 'Print on one A4' : sheets === 1 ? 'Print plan' : 'Print all sheets'
            : 'Connect printer',
        icon: status.connected ? 'print' : 'bluetooth',
        live: Boolean(printing),
        disabled: !layout || Boolean(printing),
        onPress: () => void printPlan(),
      }}
    />
  ) : undefined;

  return (
    <Screen title="Site plans" eyebrow="Construction maps" subtitle="Print big drawings at true size across A4 sheets, or fit them on one." tabBar={false} backdrop="flat" footer={footer}>
      {notice.element}
      {!source ? (
        <Animated.View entering={FadeInDown.duration(240)} style={styles.pickers}>
          <PickTile icon="document-text" title="PDF or drawing" hint="CAD exports keep their real size" onPress={() => void pickPdf()} />
          <PickTile icon="image" title="Photo of a plan" hint="From your gallery" onPress={() => void pickImage(false)} />
          <PickTile icon="scan" title="Take a photo" hint="Shoot the plan flat, from above" onPress={() => void pickImage(true)} />
        </Animated.View>
      ) : (
        <>
          <View style={controlStyles.card}>
            <View style={styles.fileRow}>
              <AppIcon name="map" size={26} color={Colors.light.text} />
              <View style={styles.flex}>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {source.name}
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {layout ? `${Math.round(layout.planWidthMm)} × ${Math.round(layout.planHeightMm)} mm drawing` : 'Reading…'}
                </ThemedText>
              </View>
              <AnimatedPressable onPress={() => setSource(null)} style={styles.change}>
                <ThemedText type="smallBold" themeColor="primaryDark">
                  Change
                </ThemedText>
              </AnimatedPressable>
            </View>
            <Segmented
              options={[
                { value: 'tile', label: 'True size', hint: 'Across A4 sheets', icon: 'grid' },
                { value: 'fit', label: 'Fit on one A4', hint: 'With scale bar', icon: 'document-text' },
              ]}
              value={mode}
              onChange={setMode}
            />
          </View>

          <View style={styles.planCard}>
            <View style={styles.planHead}>
              <ThemedText type="label" themeColor="textSecondary">
                {mode === 'tile' ? 'Tap a sheet to check it' : 'How it will print'}
              </ThemedText>
              {loading ? <ActivityIndicator size="small" color={Colors.light.primaryInk} /> : null}
            </View>
            {mode === 'tile' && thumb && layout ? (
              <TileMap thumb={thumb} layout={layout} overlapMm={Number(overlap)} selected={sheetIndex} onSelect={setSheetIndex} />
            ) : null}
            {sheetPreview ? (
              <Animated.View key={sheetPreview.uri} entering={FadeIn.duration(180)} style={styles.sheetWrap}>
                <Image source={{ uri: sheetPreview.uri }} style={[styles.sheet, { aspectRatio: sheetPreview.width / sheetPreview.height }]} contentFit="contain" />
                {mode === 'tile' && layout ? (
                  <ThemedText type="smallBold" style={styles.center}>
                    Sheet {sheetName(sheetIndex, layout.cols)} of {layout.sheets}
                  </ThemedText>
                ) : null}
              </Animated.View>
            ) : null}
          </View>

          <View style={controlStyles.card}>
            <SettingGroup
              title="Original drawing size"
              note={info?.kind === 'pdf' && info.widthMm ? `This PDF page is ${Math.round(info.widthMm)} × ${Math.round(info.heightMm ?? 0)} mm.` : 'Pick the paper the plan was drawn on.'}>
              <Segmented
                columns={3}
                options={[
                  ...(info?.kind === 'pdf' ? [{ value: 'own' as SheetSize, label: 'As in PDF' }] : []),
                  ...(['A0', 'A1', 'A2', 'A3', 'A4'] as const).map((size) => ({ value: size as SheetSize, label: size })),
                ]}
                value={sheet}
                onChange={setSheet}
              />
            </SettingGroup>
            <SettingGroup title="Drawing scale" note="Written on the plan's title block, e.g. 1:100.">
              <Segmented columns={3} options={SCALES.map((item) => ({ value: item.value, label: item.label }))} value={scale} onChange={setScale} />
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
            <ToggleRow title="Turn the plan sideways" hint="Use fewer sheets for wide drawings" icon="refresh" value={rotate} onChange={setRotate} />
            {mode === 'tile' ? (
              <SettingGroup title="Overlap between sheets" note="Extra edge to line up and tape over.">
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
            ) : (
              <ToggleRow title="North arrow" hint="Shown in the title block" icon="navigate" value={north} onChange={setNorth} />
            )}
            <SettingGroup title="Title">
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder={source.name.replace(/\.[^.]+$/, '')}
                placeholderTextColor={Colors.light.textSecondary}
                accessibilityLabel="Plan title"
                style={controlStyles.input}
              />
            </SettingGroup>
          </View>
        </>
      )}
    </Screen>
  );
}

function PickTile({ icon, title, hint, onPress }: { icon: 'document-text' | 'image' | 'scan'; title: string; hint: string; onPress: () => void }) {
  return (
    <AnimatedPressable onPress={onPress} style={styles.pick}>
      <View style={styles.pickIcon}>
        <StoryIcon name={icon} size={42} />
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

/** The whole plan with its sheet grid on top. */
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
  const stepW = 208 - overlapMm;
  const stepH = 285 - overlapMm;
  const totalW = Math.max(layout.planWidthMm, (layout.cols - 1) * stepW + 208);
  const totalH = Math.max(layout.planHeightMm, (layout.rows - 1) * stepH + 285);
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
                width: `${(208 / totalW) * 100}%`,
                height: `${(285 / totalH) * 100}%`,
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

function sheetName(index: number, cols: number) {
  const row = Math.floor(index / cols);
  let letters = '';
  let n = row;
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return `${letters}${(index % cols) + 1}`;
}

function scaleSummary(layout: PlanLayout, scale: number) {
  if (scale > 0) return `scale 1:${Math.round(scale / layout.fitRatio)} on A4`;
  return `${Math.round(layout.fitRatio * 100)}% of the original`;
}

const styles = themedStyles(() =>
  StyleSheet.create({
  pickers: {
    gap: Spacing.two,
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
    width: 42,
    height: 42,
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
    backgroundColor: Colors.light.primarySolid,
    color: Colors.light.onPrimary,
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
