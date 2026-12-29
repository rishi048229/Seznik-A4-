import { Image } from 'expo-image';
import * as Print from 'expo-print';
import { type Href, router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { WebView } from 'react-native-webview';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { FarPrintButton } from '@/components/far-print-button';
import { LevelPicker, Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PaperPicker } from '@/components/paper-picker';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { StoryIcon } from '@/components/story-icon';
import { ThemedText } from '@/components/themed-text';
import { useThermalNotice } from '@/components/thermal-notice';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { getPreview } from '@/lib/preview-session';
import { printer } from '@/lib/printer';
import { usePaperSetup } from '@/lib/printer/paper-store';
import { SHEET_SIZES, placeOptions, type PaperSetup } from '@/lib/printer/paper';
import {
  CONTENT_OPTIONS,
  FEED_OPTIONS,
  PAPER_OPTIONS,
  PRINTER_DOTS_PER_MM,
  QUALITY_OPTIONS,
  loadPrintSettings,
  nativePrintOptions,
  pagesInRange,
  printedPageMm,
  savePrintSettings,
  settingsGroup,
  type PrintSettings,
  type SettingsGroup,
} from '@/lib/printer/settings';
import { A4_POINTS } from '@/lib/printer/test-page';
import { isPrintableFile } from '@/lib/printer/thermal-driver';
import { batteryLabel, usePrinterStatus } from '@/lib/printer/use-printer';
import {
  addPrintProgressListener,
  isPrintStopped,
  isThermalPrinterAvailable,
  thermalPrinter,
  type DocumentInfo,
  type PreviewImage,
} from 'thermal-printer';

type Preset = 'document' | 'photo' | 'tattoo';

const PRESETS: { value: Preset; label: string; hint: string; art: 'doc' | 'photo' | 'tattoo' }[] = [
  { value: 'document', label: 'Document', hint: 'Sharp black text and lines', art: 'doc' },
  { value: 'photo', label: 'Photo', hint: 'Soft shading, darkest print', art: 'photo' },
  { value: 'tattoo', label: 'Tattoo', hint: 'Mirrored so it reads right on skin. Uses tattoo paper mode.', art: 'tattoo' },
];

const PRESET_SETTINGS: Record<Preset, Partial<PrintSettings>> = {
  document: { content: 'text', quality: 'standard', paper: 'roll', mirrored: false, heat: undefined },
  photo: { content: 'photo', quality: 'standard', paper: 'roll', mirrored: false, heat: undefined },
  tattoo: { content: 'text', quality: 'best', paper: 'tattoo', mirrored: true },
};

export default function PreviewScreen() {
  const [payload] = useState(getPreview);
  const group: SettingsGroup = payload ? settingsGroup(payload.kind, payload.mimeType) : 'document';
  const [settings, setSettings] = useState<PrintSettings | null>(null);
  const [preset, setPreset] = useState<Preset>(group);
  const [fileUri, setFileUri] = useState<string | null>(payload?.uri ?? null);
  // Back from the photo editor: show and print the edited picture. The print choices stay as they are.
  const untouched = payload?.edited?.from ?? payload?.uri;
  useFocusEffect(
    useCallback(() => {
      const now = getPreview();
      if (now?.uri && untouched && (now.edited?.from ?? now.uri) === untouched) setFileUri(now.uri);
    }, [untouched])
  );
  const [info, setInfo] = useState<DocumentInfo | null>(null);
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<PreviewImage | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [more, setMore] = useState(false);
  const [printing, setPrinting] = useState<{ page: number; total: number; waiting?: boolean } | null>(null);
  const [stopping, setStopping] = useState(false);
  /** Set at once on tap, before the notice and before the button is redrawn: two taps must not print twice. */
  const busy = useRef(false);
  const navigation = useNavigation();
  const status = usePrinterStatus();
  const paper = usePaperSetup();
  const notice = useThermalNotice();
  const native = isThermalPrinterAvailable();
  const renderToken = useRef(0);
  const isPrinting = printing !== null;

  // Leaving mid-page leaves the printer half way through a sheet: hold the back button until it ends.
  useEffect(() => {
    if (!isPrinting) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      Alert.alert('Still printing', 'Wait until the page comes out, then go back.');
      return true;
    });
    return () => subscription.remove();
  }, [isPrinting]);

  // Settings remembered per kind of print, then the item's own preset (e.g. Scan).
  useEffect(() => {
    if (!payload) return;
    void loadPrintSettings(group, {
      ...(payload.mirroredDefault ? { mirrored: true } : {}),
      ...payload.preset,
    })
      .then(setSettings)
      .catch(() => {
        // Settings that cannot be read fall back to the defaults already on screen.
      });
  }, [group, payload]);

  // HTML (labels, invoices, tattoos, web pages) becomes an A4 PDF the printer can render.
  useEffect(() => {
    if (!payload || payload.uri || !payload.html) return;
    let cancelled = false;
    Print.printToFileAsync({ html: payload.html, width: A4_POINTS.width, height: A4_POINTS.height })
      .then((pdf) => {
        if (!cancelled) setFileUri(pdf.uri);
      })
      .catch((error: unknown) => {
        if (!cancelled) setPreviewError(error instanceof Error ? error.message : 'Could not prepare this page.');
      });
    return () => {
      cancelled = true;
    };
  }, [payload]);

  useEffect(() => {
    if (!native || !fileUri || !isPrintableFile(fileUri)) return;
    thermalPrinter.getDocumentInfo(fileUri).then(setInfo).catch(() => setInfo(null));
  }, [fileUri, native]);

  // Redraw the dots preview whenever something that changes the printed look changes.
  const look = settings
    ? `${settings.mirrored}|${settings.orientation}|${settings.content}|${settings.contrast}|${page}|${settings.paper}|${settings.paper === 'roll' ? JSON.stringify(paper) : ''}`
    : '';
  useEffect(() => {
    if (!native || !fileUri || !settings || !isPrintableFile(fileUri)) return;
    const token = ++renderToken.current;
    const timer = setTimeout(() => {
      setRendering(true);
      thermalPrinter
        .renderPreview(fileUri, page, { ...nativePrintOptions(settings), fitPage: true })
        .then((image) => {
          if (token !== renderToken.current) return;
          setPreview(image);
          setPreviewError(null);
        })
        .catch((error: unknown) => {
          if (token === renderToken.current) setPreviewError(error instanceof Error ? error.message : 'Could not draw the preview.');
        })
        .finally(() => {
          if (token === renderToken.current) setRendering(false);
        });
    }, 160);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileUri, native, look]);

  useEffect(() => {
    const subscription = addPrintProgressListener((progress) => {
      setPrinting(progress.done ? null : { page: progress.page, total: progress.total, waiting: progress.waiting });
    });
    return () => subscription.remove();
  }, []);

  const pageCount = info?.pageCount ?? preview?.pageCount ?? 1;
  const selectedPages = useMemo(
    () => (settings ? pagesInRange(pageCount, settings.pageRange).length : pageCount),
    [pageCount, settings]
  );

  // Nothing was picked, or it came with neither a file nor a page: there is nothing to wait for.
  if (!payload || (!payload.uri && !payload.html)) {
    return (
      <Screen title="Print preview" tabBar={false} backdrop="flat">
        <EmptyState icon="document-text" title="Nothing to print yet" message="Pick a file, a photo or a tattoo first." />
        <PrimaryButton label="Go back" icon="arrow-back" onPress={() => router.back()} />
      </Screen>
    );
  }

  function update(patch: Partial<PrintSettings>) {
    setSettings((current) => (current ? { ...current, ...patch } : current));
  }

  function choosePreset(next: Preset) {
    setPreset(next);
    update(PRESET_SETTINGS[next]);
  }

  async function printNow() {
    if (!payload || !settings || printing || busy.current) return;
    if (!fileUri && previewError) {
      Alert.alert('Nothing to print', `This page could not be prepared. ${previewError}`, [
        { text: 'Stay here', style: 'cancel' },
        { text: 'Go back', onPress: () => router.back() },
      ]);
      return;
    }
    if (!fileUri) {
      Alert.alert('One moment', 'The page is still being prepared. Try again in a second.');
      return;
    }
    if (!selectedPages) {
      Alert.alert('No pages to print', `This file has ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}. Check the pages you typed.`);
      return;
    }
    busy.current = true;
    // On a nearly empty battery the printer can switch off half way down the page.
    if (lowBattery) {
      const goOn = await new Promise<boolean>((resolve) =>
        Alert.alert('Printer battery is low', `It is at ${battery}, so the printer may switch off before the page is out. Plug it in first.`, [
          { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Print anyway', onPress: () => resolve(true) },
        ], { onDismiss: () => resolve(false) })
      );
      if (!goOn) {
        busy.current = false;
        return;
      }
    }
    // Official papers (and the very first print) get the "thermal prints fade" notice first.
    const agreed = await notice.ask(payload.official, payload.officialMeta).catch(() => false);
    if (!agreed) {
      busy.current = false;
      return;
    }
    setStopping(false);
    setPrinting({ page: 0, total: selectedPages });
    // Remembered under what it was printed as, so tattoo paper picked once does not become the default for bills.
    void savePrintSettings(preset, settings).catch(() => undefined);
    let failure: unknown = null;
    try {
      await printer.print(
        {
          id: `job-${Date.now()}`,
          title: payload.title,
          kind: payload.kind,
          uriOrHtml: fileUri,
          copies: settings.copies,
          orientation: settings.orientation,
          pageRange: settings.pageRange,
          mirrored: settings.mirrored,
          createdAt: Date.now(),
          status: 'queued',
        },
        settings
      );
    } catch (error) {
      failure = error ?? new Error('Try again.');
    }
    busy.current = false;
    setPrinting(null);
    setStopping(false);
    if (failure === null) {
      Alert.alert('Printed', `${payload.title} is done. Tear it off gently.`);
      // The header's back button works while printing: only close this screen if it is still the one showing.
      if (navigation.isFocused()) router.back();
    } else if (isPrintStopped(failure)) {
      Alert.alert('Printing stopped', 'The rest was not printed.');
    } else {
      const error = failure;
      const message = error instanceof Error ? error.message : 'Try again.';
      showError(
        'Could not print',
        error,
        'Try again.',
        /connect/i.test(message)
          ? [
              { text: 'Not now', style: 'cancel' },
              { text: 'Connect printer', onPress: () => router.push('/connect' as Href) },
            ]
          : undefined
      );
    }
  }

  function stopPrinting() {
    if (thermalPrinter.cancelPrint()) setStopping(true);
    else Alert.alert('Cannot stop now', 'Nothing more is waiting to print, or the app needs an update to stop a print.');
  }

  const photo = isPhoto(payload.uri, payload.mimeType);
  const battery = batteryLabel(status.info);
  const lowBattery = battery?.endsWith('%') && Number.parseInt(battery, 10) <= 20;
  const paperMm = settings ? estimatePaperMm(info, settings, paper, selectedPages) : 0;
  const onSheets = settings?.paper === 'roll' && paper.kind !== 'roll';
  const sheetCount = settings ? selectedPages * settings.copies : 0;
  const summary = settings
    ? [
        `${settings.copies} ${settings.copies === 1 ? 'copy' : 'copies'}`,
        `${selectedPages} ${selectedPages === 1 ? 'page' : 'pages'}`,
        QUALITY_OPTIONS.find((option) => option.value === settings.quality)?.label,
        onSheets && sheetCount ? `${sheetCount} ${SHEET_SIZES[paper.size].label} ${sheetCount === 1 ? 'sheet' : 'sheets'}` : null,
        paperMm ? `about ${(paperMm / 10).toFixed(0)} cm of paper` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const footer = (
    <>
      {summary ? (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.center} accessibilityLiveRegion="polite">
          {summary}
        </ThemedText>
      ) : null}
      <PrimaryButton
        label={
          printing
            ? printing.waiting
              ? `Put in sheet ${printing.page} of ${printing.total}`
              : printing.page > 0
              ? `Printing page ${printing.page} of ${printing.total}…`
              : 'Getting ready…'
            : status.connected
              ? 'Print'
              : 'Connect printer to print'
        }
        icon={printing ? 'print' : status.connected ? 'print' : 'bluetooth'}
        live={Boolean(printing)}
        disabled={!settings || Boolean(printing)}
        onPress={() => (status.connected ? void printNow() : router.push('/connect' as Href))}
      />
      {settings && !printing && !settings.mirrored && settings.paper !== 'tattoo' ? (
        <FarPrintButton
          uri={fileUri}
          title={payload.title}
          copies={settings.copies}
          pages={pageCount > 1 && selectedPages !== pageCount ? pagesInRange(pageCount, settings.pageRange) : null}
          disabled={!selectedPages}
          before={() => notice.ask(payload.official, payload.officialMeta).catch(() => false)}
        />
      ) : null}
      {printing && settings && (printing.total > 1 || settings.copies > 1 || printing.waiting) ? (
        <PrimaryButton
          label={printing.waiting ? 'Stop printing' : stopping ? 'Stopping after this page…' : 'Stop after this page'}
          variant="secondary"
          compact
          disabled={stopping}
          onPress={stopPrinting}
        />
      ) : null}
    </>
  );

  return (
    <Screen title={payload.title} eyebrow="Print preview" tabBar={false} backdrop="flat" footer={footer}>
      {notice.element}
      {!status.connected ? (
        <Banner
          icon="bluetooth"
          text="Your printer isn't connected yet."
          action="Connect"
          onAction={() => router.push('/connect' as Href)}
        />
      ) : lowBattery ? (
        <Banner icon="battery-half" text={`Printer battery is low (${battery}). It may switch off while printing, so plug it in.`} />
      ) : null}

      <View style={styles.previewCard}>
        <View style={styles.previewHead}>
          <ThemedText type="label" themeColor="textSecondary">
            {native ? 'As it will print' : 'Preview'}
          </ThemedText>
          <View style={styles.headRight}>
            {rendering ? <ActivityIndicator size="small" color={Colors.light.primaryInk} /> : null}
            {photo ? (
              <AnimatedPressable accessibilityRole="button" accessibilityLabel="Edit this photo" disabled={isPrinting} onPress={() => router.push('/photo-edit' as Href)} style={[styles.edit, isPrinting && styles.dim]}>
                <AppIcon name="create" size={18} color={Colors.light.white} />
                <ThemedText type="smallBold" style={styles.onInk}>
                  Edit photo
                </ThemedText>
              </AnimatedPressable>
            ) : null}
          </View>
        </View>
        <View style={[styles.paper, settings?.orientation === 'landscape' && styles.paperWide]}>
          {native && preview ? (
            <Animated.View key={preview.uri} entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
              <Image source={{ uri: preview.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>
          ) : !native ? (
            <FallbackPreview uri={fileUri ?? undefined} html={payload.html} mimeType={payload.mimeType} />
          ) : previewError ? null : (
            <View style={styles.paperLoading}>
              <ActivityIndicator color={Colors.light.primaryInk} />
            </View>
          )}
        </View>
        {previewError ? (
          <ThemedText type="caption" themeColor="danger" style={styles.center}>
            {previewError}
          </ThemedText>
        ) : null}
        {pageCount > 1 ? (
          <View style={styles.pager}>
            <PagerButton icon="chevron-back" label="Previous page" disabled={page === 0} onPress={() => setPage((value) => Math.max(0, value - 1))} />
            <ThemedText type="smallBold" accessibilityLiveRegion="polite">
              Page {page + 1} of {pageCount}
            </ThemedText>
            <PagerButton
              icon="chevron-forward"
              label="Next page"
              disabled={page >= pageCount - 1}
              onPress={() => setPage((value) => Math.min(pageCount - 1, value + 1))}
            />
          </View>
        ) : null}
      </View>

      {settings ? (
        <>
          <View style={controlStyles.card}>
            <SettingGroup title="Printing as">
              <Segmented options={PRESETS} value={preset} onChange={choosePreset} />
            </SettingGroup>
            {settings.paper === 'roll' ? <PaperPicker /> : null}
            <View style={styles.copiesRow}>
              <View style={styles.flex}>
                <ThemedText type="smallBold">Copies</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Of each page
                </ThemedText>
              </View>
              <Stepper label="Copies" value={settings.copies} onChange={(copies) => update({ copies })} />
            </View>
            <AnimatedPressable
              accessibilityState={{ expanded: more }}
              onPress={() => setMore((value) => !value)}
              style={styles.moreToggle}>
              <StoryIcon name="options" size={30} />
              <View style={styles.flex}>
                <ThemedText type="smallBold">More options</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                  {optionsLine(settings)}
                </ThemedText>
              </View>
              <AppIcon name={more ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.light.textSecondary} />
            </AnimatedPressable>
          </View>

          {more ? (
            <Animated.View entering={FadeInDown.duration(220)} layout={LinearTransition.duration(220)} style={controlStyles.card}>
              <SettingGroup title="Print quality" note="Darker prints use more battery. Print speed is set by the printer.">
                <Segmented options={QUALITY_OPTIONS} value={settings.quality} onChange={(quality) => update({ quality, heat: undefined })} />
              </SettingGroup>
              <SettingGroup title="What's on the page">
                <Segmented options={CONTENT_OPTIONS} value={settings.content} onChange={(content) => update({ content })} />
              </SettingGroup>
              <SettingGroup title="Contrast" note="Raise it if text looks faint, lower it if it looks blotchy.">
                <LevelPicker value={settings.contrast} onChange={(contrast) => update({ contrast })} />
              </SettingGroup>
              <SettingGroup title="Paper type">
                <Segmented options={PAPER_OPTIONS} value={settings.paper} onChange={(paper) => update({ paper })} columns={2} />
              </SettingGroup>
              {pageCount > 1 ? (
                <SettingGroup title="Pages" note={`This file has ${pageCount} pages. Type "all", "2" or "1-3, 5".`}>
                  <TextInput
                    value={settings.pageRange}
                    onChangeText={(pageRange) => update({ pageRange })}
                    placeholder="all"
                    placeholderTextColor={Colors.light.textSecondary}
                    accessibilityLabel="Pages to print"
                    style={controlStyles.input}
                  />
                </SettingGroup>
              ) : null}
              <SettingGroup title="Orientation">
                <Segmented
                  options={[
                    { value: 'portrait', label: 'Portrait', icon: 'phone-portrait' },
                    { value: 'landscape', label: 'Landscape', icon: 'phone-landscape' },
                  ]}
                  value={settings.orientation}
                  onChange={(orientation) => update({ orientation })}
                />
              </SettingGroup>
              <ToggleRow
                title="Mirror the page"
                hint="For tattoos and iron-on transfers"
                icon="swap-horizontal"
                value={settings.mirrored}
                onChange={(mirrored) => update({ mirrored })}
              />
              {settings.paper === 'roll' && paper.kind === 'roll' ? (
                <SettingGroup title="Push paper through after printing">
                  <Segmented options={FEED_OPTIONS} value={settings.feed} onChange={(feed) => update({ feed })} />
                </SettingGroup>
              ) : null}
            </Animated.View>
          ) : null}
        </>
      ) : (
        <ActivityIndicator color={Colors.light.primaryInk} />
      )}
    </Screen>
  );
}

/** Pictures only: a PDF has its own editor. */
function isPhoto(uri?: string, mimeType?: string) {
  if (!uri || mimeType === 'image/svg+xml') return false;
  return (mimeType?.startsWith('image/') ?? false) || /\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(uri);
}

function Banner({ icon, text, action, onAction }: { icon: 'bluetooth' | 'battery-half'; text: string; action?: string; onAction?: () => void }) {
  return (
    <Animated.View entering={FadeInDown.duration(220)} style={styles.banner} accessibilityLiveRegion="polite">
      <AppIcon name={icon} size={22} color={Colors.light.text} />
      <ThemedText type="smallBold" style={styles.flex}>
        {text}
      </ThemedText>
      {action ? (
        <AnimatedPressable onPress={() => onAction?.()} style={styles.bannerAction}>
          <ThemedText type="smallBold" style={styles.onInk}>
            {action}
          </ThemedText>
        </AnimatedPressable>
      ) : null}
    </Animated.View>
  );
}

function PagerButton({ icon, label, disabled, onPress }: { icon: 'chevron-back' | 'chevron-forward'; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.pagerButton, disabled && styles.dim]}>
      <AppIcon name={icon} size={22} color={Colors.light.text} />
    </AnimatedPressable>
  );
}

/** Web / Expo Go: no printer SDK, so show the source as it is. */
function FallbackPreview({ uri, html, mimeType }: { uri?: string; html?: string; mimeType?: string }) {
  if (uri && (mimeType?.startsWith('image/') ?? false)) {
    return <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" />;
  }
  if (html) {
    return <WebView originWhitelist={['*']} source={{ html }} style={StyleSheet.absoluteFill} />;
  }
  return (
    <View style={styles.paperLoading}>
      <AppIcon name="document-text" size={40} color={Colors.light.textSecondary} />
    </View>
  );
}

/** What is behind "More options" now, so it only needs opening to change something. */
function optionsLine(settings: PrintSettings) {
  const label = <T,>(options: { value: T; label: string }[], value: T) => options.find((option) => option.value === value)?.label;
  return [
    label(QUALITY_OPTIONS, settings.quality),
    label(CONTENT_OPTIONS, settings.content),
    settings.orientation === 'landscape' ? 'Landscape' : 'Portrait',
    settings.mirrored ? 'Mirrored' : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Roll length: every page (judged by the first one), then one feed. */
function estimatePaperMm(info: DocumentInfo | null, settings: PrintSettings, paper: PaperSetup, pages: number) {
  if (!info || !pages) return 0;
  // Sheets are counted, and "Fit the page" depends on what is on each page.
  if (settings.paper === 'roll' && (paper.kind !== 'roll' || paper.rollLength === 'fit')) return 0;
  // Marked paper stops at its own edge; only a roll is pushed out further.
  const feedMm = settings.paper === 'roll' ? nativePrintOptions(settings).feedDots / PRINTER_DOTS_PER_MM : 0;
  // A set length, or 0 for A4, where each page keeps its own.
  const place = placeOptions(paper);
  const rollSet = place.rollLength === 'custom' ? place.rollMm : 0;
  const pageMm = settings.paper === 'roll' && rollSet ? rollSet : printedPageMm(info, settings.orientation === 'landscape');
  return pageMm * pages * settings.copies + feedMm;
}

const styles = themedStyles(() =>
  StyleSheet.create({
  previewCard: {
    backgroundColor: Colors.light.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    padding: Spacing.three,
    gap: 12,
    boxShadow: Glass.shadow,
  },
  previewHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  edit: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: Colors.light.primarySolid,
  },
  paper: {
    alignSelf: 'center',
    width: '78%',
    maxWidth: 320,
    aspectRatio: 210 / 297,
    backgroundColor: Colors.light.paper,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.light.border,
    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.12)',
    overflow: 'hidden',
  },
  paperWide: {
    width: '100%',
    maxWidth: 420,
    aspectRatio: 297 / 210,
  },
  paperLoading: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  pagerButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: {
    opacity: 0.35,
  },
  copiesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  moreToggle: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.light.border,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: Colors.light.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(217, 71, 47, 0.25)',
  },
  bannerAction: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: Colors.light.primarySolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onInk: {
    color: Colors.light.white,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  center: {
    textAlign: 'center',
  },
})
);
