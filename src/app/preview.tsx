import { Image } from 'expo-image';
import * as Print from 'expo-print';
import { type Href, router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { WebView } from 'react-native-webview';

import { LABEL_PAPER } from '@/lib/paper-features';
import { Alert, showError, toast } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { FarPrintRow } from '@/components/far-print-button';
import { LevelPicker, Segmented, Stepper } from '@/components/print-controls';
import { EditorBar, PaneHint, PaneRow, PickRow, type EditorTab } from '@/components/print-options';
import { PagePicker } from '@/components/page-picker';
import { LengthBox } from '@/components/paper-picker';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { useThermalNotice } from '@/components/thermal-notice';
import { Colors, themedStyles } from '@/constants/theme';
import { saveFileToPhone } from '@/lib/extract/save';
import { getPreview } from '@/lib/preview-session';
import { printer } from '@/lib/printer';
import { askPaperEdge } from '@/lib/printer/paper-edge';
import { savePaperSetup, usePaperSetup } from '@/lib/printer/paper-store';
import { ROLL_LENGTH_OPTIONS, SHEET_SIZES, SHEET_SIZE_OPTIONS, isCalibrated, placeOptions, type PaperKind, type PaperSetup } from '@/lib/printer/paper';
import {
  CONTENT_OPTIONS,
  FEED_OPTIONS,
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
import { rangeOf } from '@/lib/printer/page-range';
import { batteryPercent, beginWatch, COOL_TRIES, coolDown, endWatch, FEW_PAGES, lastPageTried, LOW_BATTERY, stopPrint } from '@/lib/printer/print-watch';
import { batteryLabel, usePrinterStatus } from '@/lib/printer/use-printer';
import {
  addPrintProgressListener,
  isPaperEdgeMissing,
  isPrintStopped,
  isThermalPrinterAvailable,
  thermalPrinter,
  type DocumentInfo,
  type PreviewImage,
} from 'thermal-printer';

type Preset = 'document' | 'photo' | 'tattoo';

const PRESETS: { value: Preset; label: string; hint: string; icon: 'text' | 'photo' | 'tattoo' }[] = [
  { value: 'document', label: 'Text and lines', hint: 'Sharp black text and lines', icon: 'text' },
  { value: 'photo', label: 'Photo', hint: 'Soft shading, darkest print', icon: 'photo' },
  { value: 'tattoo', label: 'Tattoo', hint: 'Mirrored so it reads right on skin. Uses tattoo paper mode.', icon: 'tattoo' },
];

const PRESET_SETTINGS: Record<Preset, Partial<PrintSettings>> = {
  document: { content: 'text', quality: 'standard', paper: 'roll', mirrored: false, heat: undefined },
  photo: { content: 'photo', quality: 'standard', paper: 'roll', mirrored: false, heat: undefined },
  tattoo: { content: 'text', quality: 'best', paper: 'tattoo', mirrored: true },
};

const clock = () => Date.now();

export default function PreviewScreen() {
  const [payload] = useState(getPreview);
  const group: SettingsGroup = payload ? settingsGroup(payload.kind, payload.mimeType) : 'document';
  const [settings, setSettings] = useState<PrintSettings | null>(null);
  /** The pages a print still had when the printer was lost. The next Print can go on from there. */
  const [resume, setResume] = useState<{ pages: number[]; out: number; total: number } | null>(null);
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
  /** Which settings are open above the bar; none gives the page all the room. */
  const [tab, setTab] = useState<string | null>('paper');
  /** The room for the page, so it is drawn as large as fits. */
  const [room, setRoom] = useState({ width: 0, height: 0 });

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

  const [remade, setRemade] = useState(0);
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
  }, [payload, remade]);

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
          if (token !== renderToken.current) return;
          // The phone can empty its temporary files at any time: a page we made ourselves is simply made again, once.
          if (payload?.html && !payload.uri && remade === 0 && error instanceof Error && /no longer on this phone/i.test(error.message)) {
            setFileUri(null);
            setRemade(1);
            return;
          }
          setPreviewError(error instanceof Error ? error.message : 'Could not draw the preview.');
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
    if (patch.pageRange !== undefined) setResume(null);
  }

  function choosePreset(next: Preset) {
    setPreset(next);
    update(PRESET_SETTINGS[next]);
  }

  function pressPrint() {
    if (!resume) return void printNow();
    const kept = resume;
    Alert.alert('Continue the last print?', `${kept.out} of ${kept.total} pages came out before the printer disconnected.`, [
      { text: `Continue from page ${kept.out + 1}`, onPress: () => void printNow(kept) },
      { text: 'Print from the start', onPress: () => void printNow() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  /** Low battery: charge it, print a few pages now, or go on. Null means do not print. */
  function askLowBattery(percent: number, left: number) {
    const many = left > FEW_PAGES;
    return new Promise<number | null>((resolve) =>
      Alert.alert(
        `Printer battery is at ${percent}%`,
        many
          ? `${left} pages need more battery than this. Plug the printer in first, or print fewer pages now.`
          : 'The printer may switch off before the page is out. Plug it in first if you can.',
        [
          { text: 'I will charge it first', style: 'cancel', onPress: () => resolve(null) },
          ...(many ? [{ text: `Print ${FEW_PAGES} pages now`, onPress: () => resolve(FEW_PAGES) }] : []),
          { text: many ? `Print all ${left} anyway` : 'Print anyway', onPress: () => resolve(left) },
        ],
        { onDismiss: () => resolve(null) }
      )
    );
  }

  /** `goOn`: the pages an earlier print still has, and how many of all are out. */
  async function printNow(goOn?: { pages: number[]; out: number; total: number }) {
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
    let left = goOn?.pages ?? pagesInRange(pageCount, settings.pageRange);
    const total = goOn?.total ?? left.length;
    let out = goOn?.out ?? 0;
    // A long print empties the battery: ask the printer again rather than trust what it said when it connected.
    const fresh = battery ? await thermalPrinter.getPrinterInfo().catch(() => null) : null;
    const percent = batteryPercent(batteryLabel(fresh) ?? battery);
    /** Pages for after charging. */
    let later: number[] = [];
    if (percent !== null && percent < LOW_BATTERY) {
      const now = await askLowBattery(percent, left.length);
      if (now === null) {
        busy.current = false;
        return;
      }
      later = left.slice(now);
      left = left.slice(0, now);
    }
    // Official papers (and the very first print) get the "thermal prints fade" notice first.
    const agreed = goOn ? true : await notice.ask(payload.official, payload.officialMeta).catch(() => false);
    if (!agreed) {
      busy.current = false;
      return;
    }
    setStopping(false);
    setPrinting({ page: 0, total: left.length });
    setResume(null);
    // Remembered under what it was printed as, so tattoo paper picked once does not become the default for bills.
    void savePrintSettings(preset, settings).catch(() => undefined);
    let failure: unknown = null;
    const id = `job-${clock()}`;
    for (let turn = 0; turn <= COOL_TRIES; turn += 1) {
      failure = null;
      beginWatch(out, total, percent);
      const part = left.join() === pagesInRange(pageCount, settings.pageRange).join() ? settings.pageRange : rangeOf(left);
      try {
        await printer.print(
          {
            id,
            title: payload.title,
            kind: payload.kind,
            uriOrHtml: fileUri,
            copies: settings.copies,
            orientation: settings.orientation,
            pageRange: part,
            mirrored: settings.mirrored,
            createdAt: clock(),
            status: 'queued',
          },
          { ...settings, pageRange: part }
        );
        out += left.length;
        left = [];
      } catch (error) {
        failure = error ?? new Error('Try again.');
        // The page it was at prints again: it may be only half out.
        // No mark found: that page is out (with more copies, only one of them).
        const whole = isPaperEdgeMissing(failure) && settings.copies === 1;
        const done = Math.min(left.length, lastPageTried()) - (whole ? 0 : 1);
        out += done;
        left = left.slice(done);
      }
      // Many dark pages in a row heat the print head. It cools by itself: wait, and go on.
      if (failure === null || !/too hot/i.test(failure instanceof Error ? failure.message : '') || turn === COOL_TRIES) break;
      if (!(await coolDown())) {
        failure = null;
        later = [...left, ...later];
        break;
      }
    }
    endWatch();
    busy.current = false;
    setPrinting(null);
    setStopping(false);
    const rest = failure === null ? later : [...left, ...later];
    const more = () => void printNow({ pages: rest, out, total });
    if (failure === null && rest.length) {
      Alert.alert(`${out} of ${total} pages printed`, percent !== null && percent < LOW_BATTERY ? 'Charge the printer, then print the rest.' : 'The rest is not printed yet.', [
        { text: 'Not now', style: 'cancel' },
        { text: `Print the other ${rest.length}`, onPress: more },
      ]);
    } else if (failure === null) {
      Alert.alert('Printed', `${payload.title} is done. Tear it off gently. Thermal paper fades, so keep a photocopy if you need it for long.`);
      // The header's back button works while printing: only close this screen if it is still the one showing.
      if (navigation.isFocused()) router.back();
    } else if (isPaperEdgeMissing(failure)) {
      askPaperEdge(rest.length ? `${out} of ${total} pages printed` : 'Printed', rest.length, more);
    } else if (isPrintStopped(failure)) {
      Alert.alert(
        'Printing stopped',
        total > 1 ? `${out} of ${total} pages are out.` : 'The rest was not printed.',
        total > 1 && rest.length ? [{ text: 'Close', style: 'cancel' }, { text: `Print the other ${rest.length}`, onPress: more }] : undefined
      );
    } else {
      const error = failure;
      const message = error instanceof Error ? error.message : 'Try again.';
      if (out > 0 && /connect/i.test(message)) setResume({ pages: rest, out, total });
      showError(
        'Could not print',
        error,
        'Try again.',
        /connect/i.test(message)
          ? [
              { text: 'Not now', style: 'cancel' },
              { text: 'Connect printer', onPress: () => router.push('/connect' as Href) },
            ]
          : total > 1
            ? [
                { text: 'Not now', style: 'cancel' },
                { text: `Continue from page ${out + 1}`, onPress: more },
              ]
            : undefined
      );
    }
  }

  function stopPrinting() {
    if (stopPrint()) setStopping(true);
    else Alert.alert('Cannot stop now', 'Nothing more is waiting to print, or the app needs an update to stop a print.');
  }

  const photo = isPhoto(payload.uri, payload.mimeType);
  const battery = batteryLabel(status.info);
  const percentNow = batteryPercent(battery);
  const lowBattery = percentNow !== null && percentNow < LOW_BATTERY;
  const paperMm = settings ? estimatePaperMm(info, settings, paper, selectedPages) : 0;
  const onSheets = settings?.paper === 'roll' && paper.kind !== 'roll';
  const sheetCount = settings ? selectedPages * settings.copies : 0;
  const summary = settings
    ? [
        `${settings.copies} ${settings.copies === 1 ? 'copy' : 'copies'}`,
        `${selectedPages} ${selectedPages === 1 ? 'page' : 'pages'}`,
        onSheets && sheetCount ? `${sheetCount} ${SHEET_SIZES[paper.size].label} ${sheetCount === 1 ? 'sheet' : 'sheets'}` : null,
        paperMm ? `about ${(paperMm / 10).toFixed(0)} cm of paper` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const landscape = settings?.orientation === 'landscape';
  const ratio = landscape ? 297 / 210 : 210 / 297;
  const pageWidth = Math.min(room.width, room.height * ratio);

  const editorTabs = (now: PrintSettings): EditorTab[] => {
    const normal = now.paper === 'roll';
    const look: Preset = preset === 'tattoo' ? 'tattoo' : now.content === 'photo' ? 'photo' : 'document';
    const putIn = (kind: PaperKind) => {
      void savePaperSetup({ kind });
      update({ paper: 'roll' });
    };
    return [
      ...(pageCount > 1
        ? [
            {
              id: 'pages',
              icon: 'docs' as const,
              label: 'Pages',
              value: selectedPages === pageCount ? `All ${pageCount}` : `${selectedPages} of ${pageCount}`,
              changed: selectedPages !== pageCount,
              pane: () => <PagePicker count={pageCount} page={page + 1} range={now.pageRange} onChange={(pageRange) => update({ pageRange })} />,
            },
          ]
        : []),
      {
        id: 'paper',
        icon: normal ? KIND_ICON[paper.kind] : SPECIAL_ICON[now.paper as 'tattoo' | 'label'],
        label: 'Paper',
        value: normal ? paperValue(paper) : now.paper === 'tattoo' ? 'Tattoo paper' : 'Labels',
        changed: !normal,
        pane: () => (
          <>
            <PickRow
              label="Paper in the printer"
              items={[
                { id: 'roll', icon: 'paperRoll', label: 'Roll', on: normal && paper.kind === 'roll', onPress: () => putIn('roll') },
                { id: 'sheet', icon: 'sheetA4', label: 'Sheets', on: normal && paper.kind === 'sheet', onPress: () => putIn('sheet') },
                { id: 'mark', icon: 'blackMark', label: 'Black mark', on: normal && paper.kind === 'mark', onPress: () => putIn('mark') },
                { id: 'tattoo', icon: 'stencil', label: 'Tattoo', on: now.paper === 'tattoo', onPress: () => update({ paper: 'tattoo' }) },
                ...(LABEL_PAPER ? [{ id: 'label', icon: 'tag' as const, label: 'Labels', on: now.paper === 'label', onPress: () => update({ paper: 'label' }) }] : []),
              ]}
            />
            {!normal ? (
              <PaneHint>{now.paper === 'tattoo' ? 'For tattoo transfer sheets.' : 'For stickers with a gap between them.'}</PaneHint>
            ) : paper.kind === 'roll' ? (
              <>
                <Segmented small options={ROLL_LENGTHS} value={paper.rollLength} onChange={(rollLength) => void savePaperSetup({ rollLength })} />
                {paper.rollLength === 'custom' ? <LengthBox saved={paper.rollMm} /> : null}
              </>
            ) : (
              <Segmented options={SHEETS} value={paper.size} onChange={(size) => void savePaperSetup({ size })} />
            )}
          </>
        ),
      },
      {
        id: 'darkness',
        icon: 'contrast',
        label: 'Darkness',
        value: `${labelOf(QUALITY_OPTIONS, now.quality)}, contrast ${now.contrast} of 5`,
        pane: () => (
          <>
            <PaneRow title="Contrast">
              <LevelPicker value={now.contrast} onChange={(contrast) => update({ contrast })} />
            </PaneRow>
            <PaneRow title="Heat">
              <Segmented options={HEATS} value={now.quality} onChange={(quality) => update({ quality, heat: undefined })} />
            </PaneRow>
          </>
        ),
      },
      {
        id: 'content',
        icon: PRESETS.find((option) => option.value === look)?.icon ?? 'text',
        label: 'Content',
        value: labelOf(PRESETS, look),
        pane: () => (
          <>
            <PickRow label="What is on the page" items={PRESETS.map((option) => ({ id: option.value, icon: option.icon, label: option.label, on: option.value === look, onPress: () => choosePreset(option.value) }))} />
            {look === 'tattoo' ? (
              <PaneRow title="Drawing">
                <Segmented options={DRAWINGS} value={now.content} onChange={(content) => update({ content })} />
              </PaneRow>
            ) : null}
            <PaneHint>{PRESETS.find((option) => option.value === look)?.hint}</PaneHint>
          </>
        ),
      },
      {
        id: 'layout',
        icon: 'rotatePage',
        label: 'Layout',
        value: [landscape ? 'Landscape' : 'Portrait', now.mirrored ? 'mirrored' : ''].filter(Boolean).join(', '),
        changed: landscape || now.mirrored,
        pane: () => (
          <>
            <PickRow
              label="Layout"
              items={[
                { id: 'landscape', role: 'switch', icon: 'rotatePage', label: 'Landscape', on: Boolean(landscape), onPress: () => update({ orientation: landscape ? 'portrait' : 'landscape' }) },
                { id: 'mirror', role: 'switch', icon: 'flipH', label: 'Mirror', on: now.mirrored, onPress: () => update({ mirrored: !now.mirrored }) },
                ...(normal ? [{ id: 'calibrate', role: 'button' as const, icon: 'calibrate' as const, label: 'Calibrate', on: false, onPress: () => router.push(`/calibrate?kind=${paper.kind}` as Href) }] : []),
              ]}
            />
            {normal ? <PaneHint>{isCalibrated(paper.calibration[paper.kind]) ? 'Calibrate is done for this paper.' : 'Calibrate if the print sits too high, low or to one side.'}</PaneHint> : null}
          </>
        ),
      },
      {
        id: 'copies',
        icon: 'copy',
        label: 'Copies',
        value: String(now.copies),
        changed: now.copies > 1,
        pane: () => (
          <>
            <PaneRow title="Copies" end>
              <Stepper label="Copies" value={now.copies} onChange={(copies) => update({ copies })} />
            </PaneRow>
            {normal && paper.kind === 'roll' ? (
              <PaneRow title="End gap">
                <Segmented options={FEED_OPTIONS} value={now.feed} onChange={(feed) => update({ feed })} />
              </PaneRow>
            ) : null}
            {normal && paper.kind === 'roll' ? <PaneHint>End gap is the paper pushed out at the end, to tear off.</PaneHint> : null}
          </>
        ),
      },
    ];
  };

  /** A copy in Download/A4 Seznik, where every file manager shows it. */
  async function saveCopy() {
    if (!fileUri) return;
    const ext = fileUri.match(/\.(png|jpe?g|webp|gif|heic|bmp)$/i)?.[1]?.toLowerCase();
    const name = `${payload?.title.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'A4 page'}.${ext ?? 'pdf'}`;
    try {
      const where = await saveFileToPhone(fileUri, name, ext ? `image/${ext === 'jpg' ? 'jpeg' : ext}` : 'application/pdf');
      if (where) toast({ message: `Saved in ${where}`, tone: 'success' });
    } catch (error) {
      showError('Could not save', error, 'Try again.');
    }
  }

  const canStop = Boolean(printing && settings && (printing.total > 1 || settings.copies > 1 || printing.waiting));
  // One line and one row: the bar must leave the page to the settings above it.
  const footer = (
    <>
      {settings ? <EditorBar tabs={editorTabs(settings)} openId={tab} onOpen={setTab} /> : null}
      {summary ? (
        <ThemedText type="caption" themeColor="textSecondary" style={styles.center} numberOfLines={1} accessibilityLiveRegion="polite">
          {summary}
        </ThemedText>
      ) : null}
      <FarPrintRow
        uri={fileUri}
        title={payload.title}
        copies={settings?.copies ?? 1}
        pages={settings && pageCount > 1 && selectedPages !== pageCount ? pagesInRange(pageCount, settings.pageRange) : null}
        disabled={!selectedPages}
        offer={Boolean(settings && !printing && !settings.mirrored && settings.paper !== 'tattoo')}
        before={() => notice.ask(payload.official, payload.officialMeta).catch(() => false)}>
        <PrimaryButton
          label={
            printing
              ? printing.waiting
                ? `Put in sheet ${printing.page} of ${printing.total}`
                : printing.page > 0
                  ? `Page ${printing.page} of ${printing.total}…`
                  : 'Getting ready…'
              : status.connected
                ? 'Print'
                : 'Connect'
          }
          icon={printing || status.connected ? 'print' : 'bluetooth'}
          accessibilityLabel={printing || status.connected ? undefined : 'Connect printer'}
          live={Boolean(printing)}
          compact
          disabled={!settings || Boolean(printing)}
          onPress={() => (status.connected ? pressPrint() : router.push('/connect' as Href))}
          style={styles.printButton}
        />
        {canStop ? (
          <PrimaryButton
            label={printing?.waiting ? 'Stop' : stopping ? 'Stopping…' : 'Stop'}
            accessibilityLabel={printing?.waiting ? 'Stop printing' : 'Stop after this page'}
            variant="secondary"
            compact
            disabled={stopping}
            onPress={stopPrinting}
            style={styles.stopButton}
          />
        ) : null}
      </FarPrintRow>
    </>
  );

  return (
    <Screen
      title={payload.title}
      eyebrow="Print preview"
      tabBar={false}
      scroll={false}
      backdrop="flat"
      footer={footer}
      headerRight={
        <View style={styles.headerButtons}>
          {fileUri?.startsWith('file:') ? (
            <AnimatedPressable accessibilityRole="button" accessibilityLabel="Save to this phone" disabled={isPrinting} onPress={() => void saveCopy()} style={[styles.save, isPrinting && styles.dim]}>
              <AppIcon name="save" size={20} color={Colors.light.text} />
            </AnimatedPressable>
          ) : null}
          {photo ? (
          <AnimatedPressable accessibilityRole="button" accessibilityLabel="Edit this photo" disabled={isPrinting} onPress={() => router.push('/photo-edit' as Href)} style={[styles.edit, isPrinting && styles.dim]}>
            <AppIcon name="create" size={18} color={Colors.light.onPrimary} />
            <ThemedText type="smallBold" style={styles.onInk}>
              Edit photo
            </ThemedText>
          </AnimatedPressable>
          ) : null}
        </View>
      }>
      {notice.element}
      {status.connected && lowBattery ? (
        <Banner icon="battery-half" text={`Printer battery is low (${battery}). It may switch off while printing, so plug it in.`} />
      ) : null}

      <View
        style={styles.stage}
        onLayout={(event) => {
          const { width, height } = event.nativeEvent.layout;
          setRoom({ width, height });
        }}>
        <View style={[styles.paper, { width: pageWidth, height: pageWidth / ratio }]}>
          {native && preview ? (
            <Animated.View key={preview.uri} entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
              <Image source={{ uri: preview.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />
            </Animated.View>
          ) : !native ? (
            <FallbackPreview uri={fileUri ?? undefined} html={payload.html} mimeType={payload.mimeType} />
          ) : previewError ? (
            <View style={styles.paperLoading}>
              <ThemedText type="caption" themeColor="danger" style={styles.center}>
                {previewError}
              </ThemedText>
            </View>
          ) : (
            <View style={styles.paperLoading}>
              <ActivityIndicator color={Colors.light.primaryInk} />
            </View>
          )}
        </View>
        {rendering && preview ? <ActivityIndicator size="small" color={Colors.light.primaryInk} style={styles.drawing} /> : null}
        {pageCount > 1 ? (
          <>
            <View style={styles.pageNumber}>
              <ThemedText type="caption" maxFontSizeMultiplier={1.2} accessibilityLabel={`Page ${page + 1} of ${pageCount}`} accessibilityLiveRegion="polite">
                {page + 1} / {pageCount}
              </ThemedText>
            </View>
            <View pointerEvents="box-none" style={styles.pager}>
              <PagerButton icon="chevron-back" label="Previous page" disabled={page === 0} onPress={() => setPage((value) => Math.max(0, value - 1))} />
              <PagerButton icon="chevron-forward" label="Next page" disabled={page >= pageCount - 1} onPress={() => setPage((value) => Math.min(pageCount - 1, value + 1))} />
            </View>
          </>
        ) : null}
        <AnimatedPressable accessibilityRole="button" accessibilityLabel={tab ? 'Show the page larger' : 'Show the page smaller'} onPress={() => setTab(tab ? null : 'paper')} style={styles.zoom}>
          <AppIcon name={tab ? 'zoomIn' : 'zoomOut'} size={20} color={Colors.light.text} />
        </AnimatedPressable>
      </View>
      {previewError && preview ? (
        <ThemedText type="caption" themeColor="danger" style={styles.center}>
          {previewError}
        </ThemedText>
      ) : null}
    </Screen>
  );
}

const KIND_ICON = { roll: 'paperRoll', sheet: 'sheetA4', mark: 'blackMark' } as const;
const SPECIAL_ICON = { tattoo: 'stencil', label: 'tag' } as const;
/* Names only: in the bar there is no room for the line of help under a choice. */
const namesOf = <T,>(options: { value: T; label: string }[]) => options.map(({ value, label }) => ({ value, label }));
const ROLL_LENGTHS = namesOf(ROLL_LENGTH_OPTIONS);
const SHEETS = namesOf(SHEET_SIZE_OPTIONS);
const HEATS = namesOf(QUALITY_OPTIONS);
const DRAWINGS = namesOf(CONTENT_OPTIONS);

const labelOf = <T,>(options: { value: T; label: string }[], value: T) => options.find((option) => option.value === value)?.label ?? '';

/** The paper in a few letters: "Roll, A4", "A4 sheet". */
function paperValue(paper: PaperSetup) {
  if (paper.kind !== 'roll') return `${SHEET_SIZES[paper.size].label} ${paper.kind === 'mark' ? 'mark' : 'sheet'}`;
  return paper.rollLength === 'custom' ? `Roll ${paper.rollMm} mm` : `Roll, ${labelOf(ROLL_LENGTH_OPTIONS, paper.rollLength)}`;
}

/** Pictures only: a PDF has its own editor. */
function isPhoto(uri?: string, mimeType?: string) {
  if (!uri || mimeType === 'image/svg+xml') return false;
  return (mimeType?.startsWith('image/') ?? false) || /\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(uri);
}

function Banner({ icon, text }: { icon: 'battery-half'; text: string }) {
  return (
    <Animated.View entering={FadeInDown.duration(220)} style={styles.banner} accessibilityLiveRegion="polite">
      <AppIcon name={icon} size={22} color={Colors.light.text} />
      <ThemedText type="smallBold" style={styles.flex}>
        {text}
      </ThemedText>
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
  stage: {
    flex: 1,
    minHeight: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawing: {
    position: 'absolute',
    bottom: 8,
    left: 12,
  },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  save: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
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
    backgroundColor: Colors.light.paper,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: Colors.light.border,
    boxShadow: '0 10px 24px rgba(0, 0, 0, 0.12)',
    overflow: 'hidden',
  },
  zoom: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: Colors.light.surface,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.light.border,
    alignItems: 'center',
    justifyContent: 'center',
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
  // Beside the page, not under it: on a short phone the page needs that height.
  pager: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageNumber: {
    position: 'absolute',
    top: 6,
    left: 0,
    minHeight: 30,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: Colors.light.border,
    backgroundColor: Colors.light.surface,
  },
  pagerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: {
    opacity: 0.35,
  },
  printButton: {
    flex: 1,
    minHeight: 48,
  },
  stopButton: {
    minHeight: 48,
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
  onInk: {
    color: Colors.light.onPrimary,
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
