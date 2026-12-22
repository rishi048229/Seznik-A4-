import { Image } from 'expo-image';
import * as Print from 'expo-print';
import { type Href, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { WebView } from 'react-native-webview';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { LevelPicker, Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useThermalNotice } from '@/components/thermal-notice';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { getPreview } from '@/lib/preview-session';
import { printer } from '@/lib/printer';
import {
  CONTENT_OPTIONS,
  FEED_OPTIONS,
  PAPER_OPTIONS,
  PRINTER_DOTS_PER_MM,
  QUALITY_OPTIONS,
  loadPrintSettings,
  nativePrintOptions,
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
  isThermalPrinterAvailable,
  thermalPrinter,
  type DocumentInfo,
  type PreviewImage,
} from 'thermal-printer';

type Preset = 'document' | 'photo' | 'tattoo';

const PRESETS: { value: Preset; label: string; hint: string; icon: 'document-text' | 'image' | 'sparkles' }[] = [
  { value: 'document', label: 'Document', hint: 'Sharp text', icon: 'document-text' },
  { value: 'photo', label: 'Photo', hint: 'Soft shading', icon: 'image' },
  { value: 'tattoo', label: 'Tattoo', hint: 'Mirrored', icon: 'sparkles' },
];

const PRESET_SETTINGS: Record<Preset, Partial<PrintSettings>> = {
  document: { content: 'text', quality: 'standard', paper: 'roll', mirrored: false, heat: undefined },
  photo: { content: 'photo', quality: 'best', paper: 'roll', mirrored: false, heat: undefined },
  tattoo: { content: 'text', quality: 'best', paper: 'tattoo', mirrored: true },
};

export default function PreviewScreen() {
  const payload = getPreview();
  const group: SettingsGroup = payload ? settingsGroup(payload.kind, payload.mimeType) : 'document';
  const [settings, setSettings] = useState<PrintSettings | null>(null);
  const [preset, setPreset] = useState<Preset>(group);
  const [fileUri, setFileUri] = useState<string | null>(payload?.uri ?? null);
  const [info, setInfo] = useState<DocumentInfo | null>(null);
  const [page, setPage] = useState(0);
  const [preview, setPreview] = useState<PreviewImage | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [more, setMore] = useState(false);
  const [printing, setPrinting] = useState<{ page: number; total: number } | null>(null);
  const status = usePrinterStatus();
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
    ? `${settings.mirrored}|${settings.orientation}|${settings.content}|${settings.contrast}|${page}`
    : '';
  useEffect(() => {
    if (!native || !fileUri || !settings || !isPrintableFile(fileUri)) return;
    const token = ++renderToken.current;
    const timer = setTimeout(() => {
      setRendering(true);
      thermalPrinter
        .renderPreview(fileUri, page, nativePrintOptions(settings))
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
      setPrinting(progress.done ? null : { page: progress.page, total: progress.total });
    });
    return () => subscription.remove();
  }, []);

  const pageCount = info?.pageCount ?? preview?.pageCount ?? 1;
  const selectedPages = useMemo(
    () => (settings ? countPages(pageCount, settings.pageRange) : pageCount),
    [pageCount, settings]
  );

  if (!payload) {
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
    if (!payload || !settings || printing) return;
    if (!fileUri) {
      Alert.alert('One moment', 'The page is still being prepared. Try again in a second.');
      return;
    }
    // Official papers (and the very first print) get the "thermal prints fade" notice first.
    if (!(await notice.ask(payload.official, payload.officialMeta))) return;
    setPrinting({ page: 0, total: selectedPages });
    try {
      await savePrintSettings(group, settings);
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
      Alert.alert('Printed', `${payload.title} is done. Tear it off gently.`);
      router.back();
    } catch (error) {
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
    } finally {
      setPrinting(null);
    }
  }

  const battery = batteryLabel(status.info);
  const lowBattery = battery?.endsWith('%') && Number.parseInt(battery, 10) <= 15;
  const paperMm = settings ? estimatePaperMm(info, settings, selectedPages) : 0;
  const summary = settings
    ? [
        `${settings.copies} ${settings.copies === 1 ? 'copy' : 'copies'}`,
        `${selectedPages} ${selectedPages === 1 ? 'page' : 'pages'}`,
        QUALITY_OPTIONS.find((option) => option.value === settings.quality)?.label,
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
            ? printing.page > 0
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
        <Banner icon="battery-half" text={`Printer battery is low (${battery}). Charge it soon.`} />
      ) : null}

      <View style={styles.previewCard}>
        <View style={styles.previewHead}>
          <ThemedText type="label" themeColor="textSecondary">
            {native ? 'As it will print' : 'Preview'}
          </ThemedText>
          {rendering ? <ActivityIndicator size="small" color={Colors.light.primaryInk} /> : null}
        </View>
        <View style={[styles.paper, settings?.orientation === 'landscape' && styles.paperWide]}>
          {native && preview ? (
            <Animated.View key={preview.uri} entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
              <Image source={{ uri: preview.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>
          ) : !native ? (
            <FallbackPreview uri={payload.uri} html={payload.html} mimeType={payload.mimeType} />
          ) : (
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
            <SettingGroup
              title="Printing as"
              note={preset === 'tattoo' ? 'Mirrored so it reads right on skin. Uses tattoo paper mode.' : undefined}>
              <Segmented options={PRESETS} value={preset} onChange={choosePreset} />
            </SettingGroup>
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
              <AppIcon name="options" size={22} color={Colors.light.text} selected={more} />
              <ThemedText type="smallBold" style={styles.flex}>
                More options
              </ThemedText>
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
              <SettingGroup title="Paper">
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
              <SettingGroup title="Push paper through after printing">
                <Segmented options={FEED_OPTIONS} value={settings.feed} onChange={(feed) => update({ feed })} />
              </SettingGroup>
            </Animated.View>
          ) : null}
        </>
      ) : (
        <ActivityIndicator color={Colors.light.primaryInk} />
      )}
    </Screen>
  );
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

function countPages(count: number, range: string) {
  const text = range.trim().toLowerCase();
  if (!text || text === 'all') return count;
  const pages = new Set<number>();
  for (const part of text.split(',')) {
    const [a, b] = part.split('-').map((value) => Number.parseInt(value.trim(), 10));
    if (Number.isFinite(a) && Number.isFinite(b)) {
      for (let n = a; n <= b; n += 1) if (n >= 1 && n <= count) pages.add(n);
    } else if (Number.isFinite(a) && a >= 1 && a <= count) {
      pages.add(a);
    }
  }
  return pages.size || 0;
}

/** Roll length: each page prints A4-wide (210 mm), so its length follows the page's shape; then one feed. */
function estimatePaperMm(info: DocumentInfo | null, settings: PrintSettings, pages: number) {
  if (!info) return 0;
  const ratio = settings.orientation === 'landscape' ? info.width / info.height : info.height / info.width;
  const feedMm = nativePrintOptions(settings).feedDots / PRINTER_DOTS_PER_MM;
  return 210 * ratio * pages * settings.copies + feedMm;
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
    backgroundColor: Colors.light.primaryInk,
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
