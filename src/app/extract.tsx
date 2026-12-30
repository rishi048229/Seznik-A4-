import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Share, StyleSheet, TextInput, View } from 'react-native';
import { vision, type OcrResult, type OcrScript, type SavedImage } from 'thermal-printer';

import { attempt } from '@/lib/attempt';
import { Alert, confirm, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { OcrDocEditor } from '@/components/ocr/ocr-doc-editor';
import { OcrEntityChips } from '@/components/ocr/ocr-entity-chips';
import { OcrTableGrid } from '@/components/ocr/ocr-table-grid';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { RevealOnMount } from '@/components/reveal';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { pickPhoto } from '@/lib/documents/pick';
import { readSheetRows, rowsToXlsx, safeFileName, saveToPhone } from '@/lib/extract/save';
import { handedOver } from '@/lib/hand-off';
import {
  docEntities,
  docFromText,
  docHasHindi,
  docTables,
  docToMarkdown,
  docToText,
  fromMlKit,
  insertBlock,
  newBlock,
  newId,
  ocrDocHtml,
  rowsToCsv,
  toEditableDoc,
  updateBlock,
  type OcrDoc,
  type OcrPrintMode,
} from '@/lib/ocr';
import { openPreview } from '@/lib/open-preview';

type Kind = 'image' | 'pdf' | 'sheet';
type Input = { uri: string; name: string; kind: Kind; pages?: string[] };
type Tab = 'doc' | 'text' | 'tables' | 'found' | 'images';
type FontSize = '9' | '11' | '13' | '16';

const MAX_PAGES = 30;
/** Below this a page was hard to read: suggest a better photo. */
const POOR_PAGE = 0.5;

function kindOf(name: string, mimeType?: string | null): Kind {
  const lower = name.toLowerCase();
  if (mimeType?.includes('pdf') || lower.endsWith('.pdf')) return 'pdf';
  if (/\.(xlsx?|csv|ods)$/.test(lower) || mimeType?.includes('sheet') || mimeType?.includes('excel') || mimeType?.includes('csv')) {
    return 'sheet';
  }
  return 'image';
}

export default function ExtractScreen() {
  const params = useLocalSearchParams<{ uri?: string; name?: string; kind?: Kind; start?: 'scan' }>();
  const handed = handedOver(params.uri);
  const [script, setScript] = useState<OcrScript>('latin');
  const [input, setInput] = useState<Input | null>(
    handed ? { uri: handed, name: params.name ?? 'Document', kind: params.kind ?? kindOf(params.name ?? '') } : null
  );
  const [tab, setTab] = useState<Tab>('doc');
  const [progress, setProgress] = useState<string | null>(null);
  const [doc, setDoc] = useState<OcrDoc | null>(null);
  const [textDraft, setTextDraft] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const [poor, setPoor] = useState(false);
  const [mode, setMode] = useState<OcrPrintMode>('reflow');
  const [fontSize, setFontSize] = useState<FontSize>('11');
  const [hindiFont, setHindiFont] = useState<'noto' | 'system'>('noto');
  const [images, setImages] = useState<SavedImage[]>([]);
  const [imagesRun, setImagesRun] = useState(false);
  const run = useRef(0);
  const available = vision.isAvailable();
  const startedScan = useRef(false);

  /** Reads again in another language. That replaces the text, so ask first when it was edited. */
  async function pickScript(next: OcrScript) {
    if (next === script) return;
    if (edited && input && input.kind !== 'sheet') {
      const yes = await confirm({ title: 'Read the page again?', message: 'Your edits to the text will be replaced.', confirmLabel: 'Read again', cancelLabel: 'Keep my edits', tone: 'danger' });
      if (!yes) return;
    }
    setScript(next);
  }

  const preview = input ? (input.pages?.[0] ?? (input.kind === 'image' ? input.uri : null)) : null;

  /** New input: clear the old results, then the effect below reads it. */
  function load(next: Input) {
    setEdited(false);
    setDoc(null);
    setTextDraft(null);
    setPoor(false);
    setImages([]);
    setImagesRun(false);
    setInput(next);
  }

  async function startScan() {
    const done = await attempt(async () => {
      const scan = await vision.scanDocuments({ pageLimit: MAX_PAGES });
      if (!scan || scan.pages.length === 0) return;
      load({ uri: scan.pdf ?? scan.pages[0], name: `Scan ${new Date().toLocaleDateString()}`, kind: 'image', pages: scan.pages });
    });
    if (!done.ok) {
      showError('Scanner', done.error, 'Could not open the scanner.');
    }
  }

  useEffect(() => {
    if (params.start === 'scan' && !startedScan.current && available) {
      startedScan.current = true;
      void startScan();
    }
  }, [available, params.start]);

  async function pickFile(types: string[]) {
    const done = await attempt(async () => {
      const result = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      load({ uri: asset.uri, name: asset.name, kind: kindOf(asset.name, asset.mimeType) });
    });
    if (!done.ok) {
      showError('Could not open this file', done.error, 'Try another file.');
    }
  }

  async function pickImage(fromCamera: boolean) {
    const done = await attempt(async () => {
      const payload = await pickPhoto(fromCamera);
      if (payload?.uri) load({ uri: payload.uri, name: payload.title, kind: 'image' });
    });
    if (!done.ok) {
      showError('Could not open this photo', done.error, 'Try another photo.');
    }
  }

  // Read the whole input whenever it (or the language) changes.
  useEffect(() => {
    if (!input) return;
    const ticket = ++run.current;

    void (async () => {
      const done = await attempt(async () => {
        if (input.kind === 'sheet') {
          setProgress('Reading the sheet…');
          const sheet = await readSheetRows(input.uri);
          if (ticket !== run.current) return;
          setDoc({ version: 1, title: input.name, pages: [], blocks: sheet.rows.length ? [{ id: newId(), kind: 'table', rows: sheet.rows, header: true }] : [] });
          setTab('tables');
          return;
        }
        if (!available) return;
        const results: OcrResult[] = [];
        const sources = input.pages ?? [input.uri];
        if (input.kind === 'pdf') {
          setProgress('Reading page 1…');
          const first = await vision.recognizeText(input.uri, { script, page: 0 });
          results.push(first);
          const total = Math.min(first.pageCount, MAX_PAGES);
          for (let page = 1; page < total; page += 1) {
            if (ticket !== run.current) return;
            setProgress(`Reading page ${page + 1} of ${total}…`);
            results.push(await vision.recognizeText(input.uri, { script, page }));
          }
        } else {
          for (let index = 0; index < sources.length; index += 1) {
            if (ticket !== run.current) return;
            setProgress(sources.length > 1 ? `Reading page ${index + 1} of ${sources.length}…` : 'Reading text…');
            results.push(await vision.recognizeText(sources[index], { script }));
          }
        }
        if (ticket !== run.current) return;
        // Same layout analysis as the website: reading order, columns, headings, lists, tables, fields.
        const pages = results.map((result, index) => fromMlKit(result, index));
        setDoc(toEditableDoc(pages, input.name.replace(/\.[a-z0-9]+$/i, '')));
        setTextDraft(null);
        setEdited(false);
        setPoor(pages.some((page) => page.blocks.length > 0 && page.confidence < POOR_PAGE));
        setTab('doc');

        if (input.kind === 'pdf') {
          setProgress('Looking for pictures…');
          // The text is already read: a PDF whose pictures cannot be taken out is not a failure.
          const found = await vision.extractPdfImages(input.uri).catch(() => []);
          if (ticket === run.current) {
            setImages(found);
            setImagesRun(true);
          }
        }
      });
      if (!done.ok) {
        if (ticket === run.current) showError('Could not read it', done.error, 'Try another file.');
      }
      if (ticket === run.current) setProgress(null);
    })();
  }, [available, input, script]);

  async function findObjects() {
    if (!input) return;
    setProgress('Cutting out objects… (first time downloads a small model)');
    const done = await attempt(async () => {
      const found = await vision.extractSubjects(input.pages?.[0] ?? input.uri, { background: '#FFFFFF' });
      setImages(found);
      setImagesRun(true);
      if (found.length === 0) Alert.alert('Nothing found', 'No people or objects stood out in this picture.');
    });
    if (!done.ok) {
      showError('Could not cut out objects', done.error, 'Try again.');
    }
    setProgress(null);
  }

  async function save(kind: 'txt' | 'md' | 'csv' | 'xlsx', rows: string[][] = []) {
    if (!input || !doc) return;
    const done = await attempt(async () => {
      const ok =
        kind === 'txt'
          ? await saveToPhone(safeFileName(input.name, 'txt'), 'text/plain', plain)
          : kind === 'md'
            ? await saveToPhone(safeFileName(input.name, 'md'), 'text/markdown', docToMarkdown(doc))
            : kind === 'csv'
              ? await saveToPhone(safeFileName(input.name, 'csv'), 'text/csv', `\uFEFF${rowsToCsv(rows)}`)
              : await saveToPhone(
                  safeFileName(input.name, 'xlsx'),
                  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                  rowsToXlsx(rows)
                );
      if (ok) Alert.alert('Saved', 'The file is in the folder you picked.');
    });
    if (!done.ok) {
      showError('Could not save', done.error, 'Try another folder.');
    }
  }

  async function saveImage(image: SavedImage, index: number) {
    const done = await attempt(async () => {
      const bytes = await new File(image.uri).bytes();
      const jpeg = image.uri.toLowerCase().endsWith('.jpg');
      const ok = await saveToPhone(safeFileName(`${input?.name ?? 'image'}-${index + 1}`, jpeg ? 'jpg' : 'png'), jpeg ? 'image/jpeg' : 'image/png', bytes);
      if (ok) Alert.alert('Saved', 'The picture is in the folder you picked.');
    });
    if (!done.ok) {
      showError('Could not save', done.error, 'Try another folder.');
    }
  }

  const plain = doc ? (textDraft ?? docToText(doc)) : '';
  const tables = doc ? docTables(doc) : [];
  const entities = doc ? docEntities(doc) : [];
  const hindi = doc ? docHasHindi(doc) : false;
  const hasText = Boolean(doc && (textDraft !== null ? textDraft.trim() : doc.blocks.length));

  function editTables(next: OcrDoc | null) {
    if (!next) return;
    setDoc(next);
    setEdited(true);
  }

  /** What was typed in the Text tab goes into the page when it is left, so the other tabs and the files have it too. */
  function openTab(next: Tab) {
    if (doc && textDraft !== null && next !== 'text') {
      setDoc(docFromText(textDraft, doc));
      setTextDraft(null);
    }
    setTab(next);
  }

  /** The edited document as a clean A4 page, through the usual preview and print flow. */
  function printDoc() {
    if (!doc) return;
    const source = textDraft !== null ? docFromText(textDraft, doc) : doc;
    openPreview({
      title: source.title || input?.name || 'Extracted text',
      kind: 'document',
      html: ocrDocHtml(source, { mode, fontSize: Number(fontSize), hindiFont }),
      preset: { content: 'text' },
    });
  }

  function printTables() {
    if (!doc) return;
    openPreview({
      title: `${doc.title || input?.name || 'Table'} (tables)`,
      kind: 'document',
      html: ocrDocHtml({ ...doc, blocks: tables }, { fontSize: Number(fontSize) }),
      preset: { content: 'text' },
    });
  }

  const footer =
    input && !progress && doc && tab !== 'images' ? (
      tab === 'tables' ? (
        <View style={styles.footerRow}>
          <PrimaryButton label="Excel" compact icon="download" variant="secondary" disabled={!tables.length} onPress={() => void save('xlsx', tables.flatMap((table, index) => (index ? [[''], ...table.rows] : table.rows)))} style={styles.flex} />
          <PrimaryButton label="Print" compact icon="print" disabled={!tables.length} onPress={printTables} style={styles.flex} />
        </View>
      ) : (
        <View style={styles.footerRow}>
          <PrimaryButton label="Share" compact icon="share-social" variant="secondary" disabled={!plain} onPress={() => void Share.share({ message: plain }).catch((error: unknown) => showError('Could not share', error, 'The text may be too long. Save it as a file instead.'))} style={styles.flex} />
          <PrimaryButton label="Print" compact icon="print" disabled={!hasText} onPress={printDoc} style={styles.flex} />
        </View>
      )
    ) : null;

  return (
    <Screen title="Extract" eyebrow="Text · tables · pictures" tabBar={false} backdrop="quiet" footer={footer}>
      {!available ? (
        <View style={controlStyles.card}>
          <ThemedText type="subheading">Update the app</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Reading text runs on your phone and needs the latest A4 Print app. Excel and CSV files still work.
          </ThemedText>
        </View>
      ) : null}

      {input?.kind === 'sheet' ? null : (
      <View style={controlStyles.card}>
        <SettingGroup title="Language on the page">
          <Segmented
            options={[
              { value: 'latin', label: 'English', hint: 'and other Latin' },
              { value: 'devanagari', label: 'हिंदी + English', hint: 'Hindi, Marathi…' },
            ]}
            value={script}
            onChange={(next) => void pickScript(next)}
          />
        </SettingGroup>
      </View>
      )}

      <View style={styles.sources}>
        <SourceButton icon="scan" label="Scan" hint="Auto crop" onPress={() => void startScan()} disabled={!available} />
        <SourceButton icon="image" label="Photo" hint="Gallery" onPress={() => void pickImage(false)} disabled={!available} />
        <SourceButton icon="document-text" label="PDF" hint="All pages" onPress={() => void pickFile(['application/pdf'])} disabled={!available} />
        <SourceButton
          icon="grid"
          label="Sheet"
          hint="Excel, CSV"
          onPress={() =>
            void pickFile([
              'application/vnd.ms-excel',
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'text/csv',
              'text/comma-separated-values',
            ])
          }
        />
      </View>

      {!input ? (
        <EmptyState
          icon="text"
          title="Pick something to read"
          message="Text, tables, phone numbers and more come out ready to edit and print as a clean A4 page. Best on clear, flat, well-lit printed pages; handwriting is often misread. Everything stays on your phone."
        />
      ) : (
        <RevealOnMount style={styles.results}>
          <View style={styles.fileRow}>
            {preview ? <Image source={{ uri: preview }} style={styles.thumb} contentFit="cover" /> : null}
            <View style={styles.flex}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {input.name}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {progress ??
                  (doc
                    ? `${doc.blocks.length} ${doc.blocks.length === 1 ? 'piece' : 'pieces'} of text · ${tables.length} ${tables.length === 1 ? 'table' : 'tables'} · ${entities.length} ${entities.length === 1 ? 'detail' : 'details'}`
                    : 'Nothing read yet')}
              </ThemedText>
            </View>
            {progress ? <ActivityIndicator color={Colors.light.primaryInk} /> : null}
          </View>

          {poor ? (
            <View style={styles.notice}>
              <AppIcon name="warning" size={18} color="#8A5A00" />
              <ThemedText type="caption" style={styles.noticeText}>
                Some text was hard to read. Check the parts marked “Check this”, or scan again flat and in good light.
              </ThemedText>
            </View>
          ) : null}

          <Segmented
            columns={3}
            options={[
              { value: 'doc', label: 'Edit page', hint: 'Fix, move or remove each part, then print' },
              { value: 'text', label: 'All text', hint: 'Every word in one box' },
              { value: 'tables', label: 'Tables' },
              { value: 'found', label: 'Details', hint: 'Phone numbers, dates, amounts and links' },
              { value: 'images', label: 'Pictures' },
            ]}
            value={tab}
            onChange={openTab}
          />

          {tab === 'doc' ? (
            doc ? (
              <>
                <OcrDocEditor
                  doc={doc}
                  onChange={(next) => {
                    setDoc(next);
                    setEdited(true);
                    setTextDraft(null);
                  }}
                />
                <View style={controlStyles.card}>
                  <SettingGroup
                    title="Print as"
                    note={mode === 'reflow' ? 'Text flows neatly onto as many A4 pages as it needs.' : 'Each photo becomes one A4 page with the text where it was. Best when you only fix a few words.'}>
                    <Segmented
                      options={[
                        { value: 'reflow', label: 'Clean page' },
                        { value: 'layout', label: 'Original layout' },
                      ]}
                      value={mode}
                      onChange={setMode}
                    />
                  </SettingGroup>
                  <SettingGroup title="Text size">
                    <Segmented
                      options={[
                        { value: '9', label: 'Small' },
                        { value: '11', label: 'Normal' },
                        { value: '13', label: 'Large' },
                        { value: '16', label: 'Larger' },
                      ]}
                      value={fontSize}
                      onChange={setFontSize}
                    />
                  </SettingGroup>
                  {hindi ? (
                    <SettingGroup title="Hindi font" note="Noto Sans downloads once when online; phone fonts work offline.">
                      <Segmented
                        options={[
                          { value: 'noto', label: 'Noto Sans' },
                          { value: 'system', label: 'Phone fonts' },
                        ]}
                        value={hindiFont}
                        onChange={setHindiFont}
                      />
                    </SettingGroup>
                  ) : null}
                </View>
                <View style={styles.inlineRow}>
                  <InlineButton icon="download" label="Save as text" disabled={!hasText} onPress={() => void save('txt')} />
                  <InlineButton icon="download" label="Save with headings (.md)" disabled={!hasText} onPress={() => void save('md')} />
                </View>
              </>
            ) : (
              <EmptyState icon="text" title={progress ? 'Reading…' : 'No text yet'} message="The words, tables and details on the page show up here, ready to edit." />
            )
          ) : null}

          {tab === 'text' ? (
            <View style={styles.textCard}>
              {textDraft !== null && doc ? (
                <View style={styles.inlineRow}>
                  <InlineButton
                    icon="checkmark"
                    label="Use for the page"
                    onPress={() => {
                      setDoc(docFromText(textDraft, doc));
                      setEdited(true);
                      setTextDraft(null);
                    }}
                  />
                  <InlineButton icon="arrow-undo" label="Undo" onPress={() => setTextDraft(null)} />
                </View>
              ) : null}
              <TextInput
                value={plain}
                onChangeText={(next) => {
                  setTextDraft(next);
                  setEdited(true);
                }}
                multiline
                editable={Boolean(doc)}
                placeholder={progress ? 'Reading…' : 'No text found.'}
                placeholderTextColor={Colors.light.textSecondary}
                accessibilityLabel="All text, editable"
                style={[styles.textInput, hindi && styles.hindi]}
                textAlignVertical="top"
              />
              <ThemedText type="caption" themeColor="textSecondary">
                A blank line starts a new part. “Use for the page” rebuilds Edit page from this text.
              </ThemedText>
              {plain ? <InlineButton icon="download" label="Save as text" onPress={() => void save('txt')} /> : null}
            </View>
          ) : null}

          {tab === 'tables' ? (
            <View style={styles.imagesWrap}>
              {tables.length === 0 ? (
                <EmptyState icon="grid" title="No table yet" message="Tables come from text that lines up in rows and columns, like bills, lists and price sheets." />
              ) : (
                tables.map((table, index) => (
                  <View key={table.id} style={styles.textCard}>
                    <ThemedText type="smallBold">Table {index + 1}</ThemedText>
                    <OcrTableGrid
                      rows={table.rows}
                      header={table.header}
                      onChange={(rows) => editTables(doc && updateBlock(doc, table.id, { rows }))}
                      onHeader={(header) => editTables(doc && updateBlock(doc, table.id, { header }))}
                    />
                    <View style={styles.inlineRow}>
                      <InlineButton icon="download" label="Save for Excel" onPress={() => void save('csv', table.rows)} />
                      <InlineButton icon="download" label="Excel" onPress={() => void save('xlsx', table.rows)} />
                    </View>
                  </View>
                ))
              )}
              {doc ? <InlineButton icon="add" label="Add a table" onPress={() => editTables(insertBlock(doc, newBlock('table')))} /> : null}
            </View>
          ) : null}

          {tab === 'found' ? <OcrEntityChips entities={entities} /> : null}

          {tab === 'images' ? (
            <View style={styles.imagesWrap}>
              {input.kind === 'image' ? (
                <PrimaryButton label={imagesRun ? 'Find objects again' : 'Cut out objects & people'} icon="cut" variant="secondary" disabled={Boolean(progress)} onPress={() => void findObjects()} />
              ) : null}
              {images.length === 0 ? (
                <EmptyState
                  icon="images"
                  title={imagesRun ? 'No pictures found' : input.kind === 'pdf' ? 'Looking for pictures' : 'Cut out what matters'}
                  message={input.kind === 'pdf' ? 'Photos stored inside the PDF show up here.' : 'Each person or object comes out on its own, on white, ready to print or save.'}
                />
              ) : (
                <View style={styles.grid}>
                  {images.map((image, index) => (
                    <View key={image.uri} style={styles.imageTile}>
                      <Image source={{ uri: image.uri }} style={styles.imageThumb} contentFit="contain" />
                      <View style={styles.imageActions}>
                        <AnimatedPressable accessibilityLabel={`Save picture ${index + 1}`} onPress={() => void saveImage(image, index)} style={styles.iconButton}>
                          <AppIcon name="download" size={18} color={Colors.light.text} />
                        </AnimatedPressable>
                        <AnimatedPressable
                          accessibilityLabel={`Print picture ${index + 1}`}
                          onPress={() => openPreview({ title: `Picture ${index + 1}`, kind: 'image', uri: image.uri, mimeType: 'image/png', preset: { content: 'photo' } })}
                          style={styles.iconButton}>
                          <AppIcon name="print" size={18} color={Colors.light.text} />
                        </AnimatedPressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          ) : null}
        </RevealOnMount>
      )}
    </Screen>
  );
}

function SourceButton({ icon, label, hint, onPress, disabled }: { icon: AppIconName; label: string; hint: string; onPress: () => void; disabled?: boolean }) {
  return (
    <AnimatedPressable accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.source, disabled && styles.dim]}>
      <AppIcon name={icon} size={26} color={Colors.light.primaryInk} />
      <ThemedText type="smallBold" style={styles.centered}>
        {label}
      </ThemedText>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.centered}>
        {hint}
      </ThemedText>
    </AnimatedPressable>
  );
}

function InlineButton({ icon, label, onPress, disabled }: { icon: AppIconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <AnimatedPressable accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.inlineButton, disabled && styles.dim]}>
      <AppIcon name={icon} size={18} color={Colors.light.text} />
      <ThemedText type="smallBold">{label}</ThemedText>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  flex: {
    flex: 1,
  },
  dim: {
    opacity: 0.45,
  },
  footerRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  centered: {
    textAlign: 'center',
  },
  sources: {
    flexDirection: 'row',
    gap: 8,
  },
  source: {
    flex: 1,
    minHeight: 96,
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 4,
    boxShadow: Glass.shadow,
  },
  results: {
    gap: Spacing.three,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.light.surface,
  },
  textCard: {
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  textInput: {
    minHeight: 220,
    color: Colors.light.text,
    fontFamily: BrandFonts.medium,
    fontSize: 15,
    lineHeight: 22,
  },
  inlineButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hindi: {
    // Switzer has no Devanagari: let the system font draw Hindi.
    fontFamily: undefined,
    lineHeight: 26,
  },
  notice: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#FFF1C7',
  },
  noticeText: {
    flex: 1,
    color: '#8A5A00',
  },
  imagesWrap: {
    gap: Spacing.three,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  imageTile: {
    width: '48%',
    borderRadius: 18,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Colors.light.border,
    padding: 8,
    gap: 8,
  },
  imageThumb: {
    width: '100%',
    aspectRatio: 1,
  },
  imageActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.light.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
);
