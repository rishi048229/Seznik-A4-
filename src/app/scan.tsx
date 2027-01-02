import { attempt } from '@/lib/attempt';
import { Alert, showError } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as Print from 'expo-print';
import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { vision, type ScanResult } from 'thermal-printer';

import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { RevealOnMount } from '@/components/reveal';
import { Screen } from '@/components/screen';
import { SignaturePad, signatureSvg } from '@/components/signature-pad';
import { ThemedText } from '@/components/themed-text';
import { StoryIcon } from '@/components/story-icon';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { mergePdfs } from '@/lib/convert/pdf-tools';
import { safeFileName, saveToPhone } from '@/lib/extract/save';
import { handOff } from '@/lib/hand-off';
import { sendPages } from '@/lib/handwriting/edit';
import { openPreview } from '@/lib/open-preview';
import { toDataUri } from '@/lib/printables/image-data';

const SIGNATURE_KEY = 'a4.print.signature.v1';

type Place = 'right' | 'center' | 'left';
type Pages = 'last' | 'all';

/** The scanner's limit per session, and for all batches together. */
const MAX_PAGES = 30;

/** A saved signature is a list of SVG path strings; anything else (a damaged synced value) is ignored. */
function parseStrokes(raw: string | null): string[] | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every((s) => typeof s === 'string') ? (parsed as string[]) : null;
  } catch {
    return null;
  }
}

/** Appends a new scan batch to the pages already scanned, joining the two PDFs into one. */
async function appendScan(prev: ScanResult, next: ScanResult): Promise<ScanResult> {
  const pages = [...prev.pages, ...next.pages];
  let pdf: string | null = null;
  if (prev.pdf && next.pdf) {
    try {
      const merged = await mergePdfs([await new File(prev.pdf).bytes(), await new File(next.pdf).bytes()], 'Scan');
      const out = new File(Paths.cache, `scan-${Date.now()}.pdf`);
      out.create({ overwrite: true });
      out.write(merged);
      pdf = out.uri;
    } catch {
      pdf = null; // Printing then goes through the page images (the HTML path), which covers every page.
    }
  }
  return { pages, pdf, pageCount: pages.length };
}

export default function ScanScreen() {
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [strokes, setStrokes] = useState<string[]>([]);
  const [editing, setEditing] = useState(false);
  const [sign, setSign] = useState(false);
  const [place, setPlace] = useState<Place>('right');
  const [pages, setPages] = useState<Pages>('last');
  const [dated, setDated] = useState(true);
  const [busy, setBusy] = useState(false);
  const available = vision.isAvailable();

  useEffect(() => {
    AsyncStorage.getItem(SIGNATURE_KEY)
      .then((raw) => {
        const saved = parseStrokes(raw);
        if (saved) setStrokes(saved);
      })
      .catch(() => undefined);
  }, []);

  /** `add`: keep the pages already scanned and append the new ones ("Add pages"). */
  async function startScan(add = false) {
    const have = add && scan ? scan.pages.length : 0;
    if (have >= MAX_PAGES) {
      Alert.alert('That’s 30 pages', 'Print or save these pages first, then start a new scan.');
      return;
    }
    const done = await attempt(async () => {
      const result = await vision.scanDocuments({ pageLimit: MAX_PAGES - have });
      if (!result || result.pages.length === 0) return;
      if (add && scan) {
        setBusy(true);
        const merged = await appendScan(scan, result);
        setScan(merged);
        setBusy(false);
      } else {
        setScan(result);
      }
    });
    if (!done.ok) {
      setBusy(false);
      showError('Scanner', done.error, 'Could not open the scanner.');
    }
  }

  async function saveSignature(next: string[]) {
    setStrokes(next);
    await AsyncStorage.setItem(SIGNATURE_KEY, JSON.stringify(next));
  }

  function signatureMissing() {
    if (!sign || strokes.length > 0) return false;
    Alert.alert('No signature yet', '“Sign it” is on. Draw your signature first, or turn it off to go on without one.');
    return true;
  }

  /** The scanned pages as A4 pages, with the signature on them when `signing`. */
  async function pagesHtml(from: ScanResult, signing: boolean) {
    const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const stamp = signing ? `<div class="sig ${place}">${signatureSvg(strokes, 48)}${dated ? `<div class="date">${escapeHtml(date)}</div>` : ''}</div>` : '';
    const blocks: string[] = [];
    for (let index = 0; index < from.pages.length; index += 1) {
      // Scaled to print resolution one page at a time: 30 full-size scans as base64 can run a phone out of memory.
      const data = await toDataUri(from.pages[index], 'image/jpeg');
      const signed = pages === 'all' || index === from.pages.length - 1;
      blocks.push(`<div class="page"><img src="${data}" alt="" />${signed ? stamp : ''}</div>`);
    }
    return wrapPrintHtml(
      blocks.join(''),
      `
      @page { size: A4; margin: 6mm; }
      body { padding: 0; }
      .page { position: relative; height: 284mm; page-break-after: always; display: flex; align-items: flex-start; justify-content: center; }
      .page:last-child { page-break-after: auto; }
      .page img { max-width: 100%; max-height: 284mm; object-fit: contain; }
      .sig { position: absolute; bottom: 12mm; text-align: center; }
      .sig.right { right: 12mm; } .sig.left { left: 12mm; } .sig.center { left: 50%; transform: translateX(-50%); }
      .date { font-size: 8pt; margin-top: 1mm; }
      `
    );
  }

  async function print() {
    if (!scan || signatureMissing()) return;
    const signing = sign;
    if (!signing && (scan.pdf || scan.pages.length === 1)) {
      if (scan.pdf) {
        openPreview({ title: 'Scan', kind: 'document', uri: scan.pdf, mimeType: 'application/pdf', pageCount: scan.pageCount, preset: { content: 'text', contrast: 3 } });
      } else {
        openPreview({ title: 'Scan', kind: 'image', uri: scan.pages[0], mimeType: 'image/jpeg', preset: { content: 'text', contrast: 3 } });
      }
      return;
    }
    setBusy(true);
    const done = await attempt(async () => {
      openPreview({
        title: signing ? 'Signed scan' : 'Scan',
        kind: 'document',
        pageCount: scan.pages.length,
        html: await pagesHtml(scan, signing),
        preset: { content: 'text', contrast: 3 },
      });
    });
    if (!done.ok) {
      showError('Could not prepare the pages', done.error, 'Try again.');
    }
    setBusy(false);
  }

  async function savePdf() {
    if (!scan || signatureMissing()) return;
    setBusy(true);
    const done = await attempt(async () => {
      const uri = sign || !scan.pdf ? (await Print.printToFileAsync({ html: await pagesHtml(scan, sign), width: 595, height: 842 })).uri : scan.pdf;
      const bytes = await new File(uri).bytes();
      const ok = await saveToPhone(safeFileName(`${sign ? 'Signed scan' : 'Scan'} ${new Date().toISOString().slice(0, 10)}`, 'pdf'), 'application/pdf', bytes);
      if (ok) Alert.alert('Saved', `The ${sign ? 'signed ' : ''}PDF is in ${ok}.`);
    });
    setBusy(false);
    if (!done.ok) {
      showError('Could not save', done.error, 'Try another folder.');
    }
  }

  const footer = scan ? (
    <PrimaryButton label={busy ? 'Preparing…' : `Print ${scan.pages.length} ${scan.pages.length === 1 ? 'page' : 'pages'}`} icon="print" disabled={busy} onPress={() => void print()} />
  ) : null;

  return (
    <Screen title="Scan & sign" eyebrow="Paper to PDF" tabBar={false} backdrop="quiet" footer={footer}>
      {!available ? (
        <View style={controlStyles.card}>
          <ThemedText type="subheading">Update the app</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            The scanner needs the latest Seznik A4 app. Install the new version and open this again.
          </ThemedText>
        </View>
      ) : null}

      {!scan ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.intro}>
          <View style={styles.introArt}>
            <StoryIcon name="scan" size={84} />
          </View>
          <ThemedText type="heading" style={styles.center}>
            Clean scans, straight to paper
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Finds the page edges, straightens it and removes shadows. Scan many pages, sign them, print or save as PDF.
          </ThemedText>
          <PrimaryButton label="Scan pages" icon="camera" disabled={!available} onPress={() => void startScan()} style={styles.stretch} />
        </Animated.View>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
            {scan.pages.map((page, index) => (
              <View key={page} style={styles.thumbWrap}>
                <Image source={{ uri: page }} style={styles.thumb} contentFit="cover" />
                <ThemedText type="caption" style={styles.center}>
                  {index + 1}
                </ThemedText>
              </View>
            ))}
          </ScrollView>

          <View style={styles.actions}>
            <PrimaryButton label="Add pages" icon="add" variant="secondary" compact disabled={busy} onPress={() => void startScan(true)} style={styles.flex} />
            <PrimaryButton
              label={!scan.pdf && scan.pages.length > 1 ? 'Read page 1' : 'Read text'}
              icon="text"
              variant="secondary"
              compact
              onPress={() =>
                router.push(
                  `/extract?uri=${handOff(scan.pdf ?? scan.pages[0])}&name=Scan&kind=${scan.pdf ? 'pdf' : 'image'}` as Href
                )
              }
              style={styles.flex}
            />
          </View>
          <PrimaryButton
            label="Remove handwriting"
            icon="eraser"
            variant="secondary"
            disabled={busy}
            onPress={() => {
              sendPages(scan.pages);
              router.push('/remove-handwriting' as Href);
            }}
          />
          <PrimaryButton label={sign ? 'Save signed PDF to phone' : 'Save PDF to phone'} icon="download" variant="ghost" disabled={busy} onPress={() => void savePdf()} />

          <View style={controlStyles.card}>
            <ToggleRow title="Sign it" hint="Your signature, printed on the page" icon="create" value={sign} onChange={setSign} />
            {sign ? (
              <RevealOnMount style={styles.signOptions}>
                {strokes.length === 0 || editing ? (
                  <View style={styles.padWrap}>
                    <SignaturePad strokes={strokes} onChange={(next) => {
                        // The pad stays open for the next stroke until Done.
                        setEditing(true);
                        void saveSignature(next);
                      }}
                    />
                    <View style={styles.actions}>
                      <PrimaryButton label="Clear" icon="trash" variant="ghost" compact onPress={() => void saveSignature([])} style={styles.flex} />
                      <PrimaryButton label="Done" icon="checkmark" variant="secondary" compact disabled={strokes.length === 0} onPress={() => setEditing(false)} style={styles.flex} />
                    </View>
                  </View>
                ) : (
                  <View style={styles.savedSig}>
                    <ThemedText type="caption" themeColor="textSecondary">
                      Saved signature
                    </ThemedText>
                    <View style={styles.sigPreview}>
                      <SignaturePreview strokes={strokes} />
                    </View>
                    <PrimaryButton label="Sign again" icon="create" variant="ghost" onPress={() => setEditing(true)} />
                  </View>
                )}
                <SettingGroup title="Where on the page">
                  <Segmented
                    options={[
                      { value: 'left', label: 'Left' },
                      { value: 'center', label: 'Middle' },
                      { value: 'right', label: 'Right' },
                    ]}
                    value={place}
                    onChange={setPlace}
                  />
                </SettingGroup>
                <SettingGroup title="Which pages">
                  <Segmented
                    options={[
                      { value: 'last', label: 'Last page' },
                      { value: 'all', label: 'Every page' },
                    ]}
                    value={pages}
                    onChange={setPages}
                  />
                </SettingGroup>
                <ToggleRow title="Date under signature" icon="calendar" value={dated} onChange={setDated} />
              </RevealOnMount>
            ) : null}
          </View>
        </>
      )}
    </Screen>
  );
}

function SignaturePreview({ strokes }: { strokes: string[] }) {
  // Read-only: a pad that ignores new strokes.
  return <SignaturePad strokes={strokes} onChange={() => {}} />;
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
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
  stretch: {
    alignSelf: 'stretch',
    marginTop: Spacing.three,
  },
  thumbs: {
    gap: 10,
    paddingVertical: 4,
  },
  thumbWrap: {
    gap: 4,
  },
  thumb: {
    width: 96,
    height: 136,
    borderRadius: 10,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  signOptions: { gap: 18 },
  padWrap: {
    gap: Spacing.two,
  },
  savedSig: {
    gap: 6,
  },
  sigPreview: {
    pointerEvents: 'none',
  },
})
);
