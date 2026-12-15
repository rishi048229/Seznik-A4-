import { Alert, showError } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { vision, type ScanResult } from 'thermal-printer';

import { AppIcon } from '@/components/app-icon';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { SignaturePad, signatureSvg } from '@/components/signature-pad';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { safeFileName, saveToPhone } from '@/lib/extract/save';
import { openPreview } from '@/lib/open-preview';

const SIGNATURE_KEY = 'a4.print.signature.v1';

type Place = 'right' | 'center' | 'left';
type Pages = 'last' | 'all';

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
    void AsyncStorage.getItem(SIGNATURE_KEY).then((raw) => {
      if (raw) setStrokes(JSON.parse(raw) as string[]);
    });
  }, []);

  async function startScan() {
    try {
      const result = await vision.scanDocuments({ pageLimit: 30 });
      if (result && result.pages.length > 0) setScan(result);
    } catch (error) {
      showError('Scanner', error, 'Could not open the scanner.');
    }
  }

  async function saveSignature(next: string[]) {
    setStrokes(next);
    await AsyncStorage.setItem(SIGNATURE_KEY, JSON.stringify(next));
  }

  async function print() {
    if (!scan) return;
    if (!sign || strokes.length === 0) {
      if (scan.pdf) {
        openPreview({ title: 'Scan', kind: 'document', uri: scan.pdf, mimeType: 'application/pdf', pageCount: scan.pageCount, preset: { content: 'text', contrast: 3 } });
      } else {
        openPreview({ title: 'Scan', kind: 'image', uri: scan.pages[0], mimeType: 'image/jpeg', preset: { content: 'text', contrast: 3 } });
      }
      return;
    }
    setBusy(true);
    try {
      const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      const stamp = `<div class="sig ${place}">${signatureSvg(strokes, 48)}${dated ? `<div class="date">${escapeHtml(date)}</div>` : ''}</div>`;
      const blocks: string[] = [];
      for (let index = 0; index < scan.pages.length; index += 1) {
        const data = await new File(scan.pages[index]).base64();
        const signed = pages === 'all' || index === scan.pages.length - 1;
        blocks.push(`<div class="page"><img src="data:image/jpeg;base64,${data}" alt="" />${signed ? stamp : ''}</div>`);
      }
      openPreview({
        title: 'Signed scan',
        kind: 'document',
        pageCount: scan.pages.length,
        html: wrapPrintHtml(
          blocks.join(''),
          `
          @page { size: A4; margin: 6mm; }
          body { padding: 0; }
          .page { position: relative; height: 285mm; page-break-after: always; display: flex; align-items: flex-start; justify-content: center; }
          .page:last-child { page-break-after: auto; }
          .page img { max-width: 100%; max-height: 285mm; object-fit: contain; }
          .sig { position: absolute; bottom: 12mm; text-align: center; }
          .sig.right { right: 12mm; } .sig.left { left: 12mm; } .sig.center { left: 50%; transform: translateX(-50%); }
          .date { font-size: 8pt; margin-top: 1mm; }
          `
        ),
        preset: { content: 'text', contrast: 3 },
      });
    } catch (error) {
      showError('Could not prepare the pages', error, 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function savePdf() {
    if (!scan?.pdf) return;
    try {
      const bytes = await new File(scan.pdf).bytes();
      const ok = await saveToPhone(safeFileName(`Scan ${new Date().toISOString().slice(0, 10)}`, 'pdf'), 'application/pdf', bytes);
      if (ok) Alert.alert('Saved', 'The PDF is in the folder you picked.');
    } catch (error) {
      showError('Could not save', error, 'Try another folder.');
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
            The scanner needs the latest A4 Print app. Install the new version and open this again.
          </ThemedText>
        </View>
      ) : null}

      {!scan ? (
        <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.intro}>
          <View style={styles.introArt}>
            <AppIcon name="scan" size={56} color={Colors.light.primaryInk} />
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
            <PrimaryButton label="Add pages" icon="add" variant="secondary" onPress={() => void startScan()} style={styles.flex} />
            <PrimaryButton
              label="Read text"
              icon="text"
              variant="secondary"
              onPress={() =>
                router.push(
                  `/extract?uri=${encodeURIComponent(scan.pdf ?? scan.pages[0])}&name=Scan&kind=${scan.pdf ? 'pdf' : 'image'}` as Href
                )
              }
              style={styles.flex}
            />
          </View>
          {scan.pdf ? <PrimaryButton label="Save PDF to phone" icon="download" variant="ghost" onPress={() => void savePdf()} /> : null}

          <View style={controlStyles.card}>
            <ToggleRow title="Sign it" hint="Your signature, printed on the page" icon="create" value={sign} onChange={setSign} />
            {sign ? (
              <>
                {strokes.length === 0 || editing ? (
                  <View style={styles.padWrap}>
                    <SignaturePad strokes={strokes} onChange={(next) => void saveSignature(next)} />
                    <View style={styles.actions}>
                      <PrimaryButton label="Clear" icon="trash" variant="ghost" onPress={() => void saveSignature([])} style={styles.flex} />
                      <PrimaryButton label="Done" icon="checkmark" variant="secondary" disabled={strokes.length === 0} onPress={() => setEditing(false)} style={styles.flex} />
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
              </>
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
