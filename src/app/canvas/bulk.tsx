import * as DocumentPicker from 'expo-document-picker';
import { type Href, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { PageCanvas } from '@/components/canvas/page-canvas';
import { UpgradeSheet } from '@/components/canvas/template-browser';
import { measureTextHeightMm, useCanvasFonts } from '@/components/canvas/text-layout';
import { Segmented, Text, TextInput, ToolButton } from '@/components/canvas/ui';
import { PlusTag } from '@/components/plus-tag';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { PAGE_MARGIN } from '@/constants/layout';
import { BrandFonts, Colors, MaxContentWidth, Radius, Spacing, themedStyles } from '@/constants/theme';
import {
  canFill,
  contentOf,
  fitsPerSheet,
  FREE_ROWS,
  guessHeadingRow,
  guessSlots,
  isBlankLine,
  isSerious,
  issueText,
  makeTable,
  openList,
  parseDelimited,
  planFill,
  planSheets,
  putSlot,
  rowDoc,
  rowName,
  sheetCount,
  tokensOf,
  validSlots,
  withBlankLines,
  type FillPlan,
  type ListFile,
  type ListTable,
  type RowIssue,
  type Slot,
} from '@/lib/canvas/bulk-fill';
import { checkRows, makeBulkPdf, type Stop } from '@/lib/canvas/bulk-run';
import { getBulkDoc } from '@/lib/canvas/bulk-session';
import { estimateTextHeight } from '@/lib/canvas/factory';
import type { Doc, TextEl } from '@/lib/canvas/types';
import { readBytes, sharePdf } from '@/lib/convert/phone-files';
import { Alert, confirm, showError } from '@/lib/dialog';
import { openPreview } from '@/lib/open-preview';
import { isPaid } from '@/lib/plan';
import { pagesInRange } from '@/lib/printer/page-range';
import { officialMetaOf } from '@/lib/printer/thermal-notice';
import { syncController, useSync } from '@/lib/sync/manager';

/**
 * "Fill from a list": a design and an Excel or CSV list make one page per row. Four steps: the list, which column
 * goes where, a look at the rows, print or PDF. The rules are in lib/canvas/bulk-fill.ts, the page making in
 * lib/canvas/bulk-run.ts. The list stays in the phone's memory and is never saved or sent.
 */
export default function BulkFillPage() {
  const [doc] = useState(getBulkDoc);
  if (doc) return <BulkFill doc={doc} />;
  return (
    <Screen title="Fill from a list" tabBar={false}>
      <ThemedText>Open a design in Canvas first, then choose “Fill from a list” in its Page tab.</ThemedText>
      <PrimaryButton label="Go to Canvas" onPress={() => router.replace('/canvas' as Href)} />
    </Screen>
  );
}

type Step = 1 | 2 | 3 | 4;
type Source = { name: string; file: ListFile; sheet: string; grid: string[][]; headingRow: number };
type Picked = { elId: string; start: number; end: number; whole: boolean };

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: 'List' },
  { n: 2, label: 'Match' },
  { n: 3, label: 'Check' },
  { n: 4, label: 'Print' },
];

/** The last list and matching, for going back to the design and in again. Memory only. */
let last: { source: Source; docId: string; slots: Slot[]; texts: Record<string, string> } | null = null;

function textOf(design: Doc, page: number, elId: string) {
  const el = design.pages[page]?.elements.find((e) => e.id === elId);
  return el && canFill(el) ? contentOf(el) : '';
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function BulkFill({ doc }: { doc: Doc }) {
  const provider = useCanvasFonts();
  const sync = useSync();
  const design = useMemo(() => withBlankLines(doc), [doc]);
  const [source, setSource] = useState<Source | null>(() => last?.source ?? null);
  const [slots, setSlots] = useState<Slot[]>(() => {
    if (!last) return [];
    const table = makeTable(last.source.grid, last.source.headingRow);
    const kept = last.docId === doc.id ? validSlots(design, table, last.slots, last.texts) : [];
    return kept.length ? kept : guessSlots(design, table);
  });
  const [step, setStep] = useState<Step>(1);
  const [reading, setReading] = useState(false);
  const [row, setRow] = useState(0);
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [found, setFound] = useState<{ plan: FillPlan; issues: RowIssue[] } | null>(null);
  const [which, setWhich] = useState<'all' | 'some'>('all');
  const [range, setRange] = useState('1-10');
  const [many, setMany] = useState(true);
  const [busy, setBusy] = useState<{ what: 'pdf' | 'print'; done: number; total: number } | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [checking, setChecking] = useState(false);
  const stop = useRef<Stop>({ stopped: false });

  const paid = isPaid(sync.user?.plan);
  const table = useMemo(() => (source ? makeTable(source.grid, source.headingRow) : null), [source]);
  const plan = useMemo(() => {
    const measure = (el: TextEl) => measureTextHeightMm(el, provider) || estimateTextHeight(el);
    return table ? planFill(design, table, slots, measure) : null;
  }, [design, table, slots, provider]);
  const count = table?.rows.length ?? 0;
  const shownRow = Math.min(row, Math.max(0, count - 1));
  const shownPage = Math.min(page, design.pages.length - 1);
  const shown = useMemo(() => (plan && count ? rowDoc(plan, shownRow) : design), [plan, count, design, shownRow]);
  const free = !paid && count > FREE_ROWS;
  const rows = useMemo(() => {
    if (free) return Array.from({ length: FREE_ROWS }, (_, i) => i);
    return pagesInRange(count, which === 'all' ? 'all' : range || '0').map((n) => n - 1);
  }, [free, count, which, range]);
  const perSheet = fitsPerSheet(design);
  const sheets = useMemo(() => planSheets(design, many), [design, many]);
  const total = sheetCount(sheets, rows.length, design.pages.length);
  const issues = found && found.plan === plan ? found.issues : null;

  useEffect(() => {
    if (!source) return;
    last = { source, docId: doc.id, slots, texts: Object.fromEntries(slots.map((slot) => [slot.elId, textOf(design, slot.page, slot.elId)])) };
  }, [source, slots, doc.id, design]);

  useEffect(() => {
    if (step < 3 || !plan) return;
    const work: Stop = { stopped: false };
    void checkRows(plan, work).then((list) => list && setFound({ plan, issues: list }));
    return () => {
      work.stopped = true;
    };
  }, [step, plan]);

  // Leaving the page stops the work.
  useEffect(
    () => () => {
      // The latest job, on purpose.
      // eslint-disable-next-line react-hooks/exhaustive-deps
      stop.current.stopped = true;
    },
    []
  );

  function accept(next: Source) {
    setSource(next);
    setSlots(guessSlots(design, makeTable(next.grid, next.headingRow)));
    setPicked(null);
    setRow(0);
  }

  function take(name: string, file: ListFile, sheet: string) {
    const grid = file.grid(sheet);
    if (!grid.length) {
      Alert.alert('This list is empty', 'Choose a sheet or a file that has rows in it.');
      return;
    }
    accept({ name, file, sheet, grid, headingRow: guessHeadingRow(grid) });
  }

  async function pickFile() {
    setReading(true);
    try {
      // Every type: phones give .csv and .xls files many different types, and some would not be shown.
      const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
      const asset = result.canceled ? null : result.assets[0];
      if (asset) {
        const list = await openList(await readBytes(asset.uri));
        if (list.sheets.length) take(asset.name, list, list.sheets[0]);
        else Alert.alert('There is nothing in this file', 'Choose an Excel or CSV file with rows in it.');
      }
    } catch (error) {
      const locked = /password|encrypt/i.test(String(error));
      Alert.alert('This file could not be read', locked ? 'It has a password. Open it in Excel, remove the password and save it again.' : 'Save it from Excel as .xlsx or .csv and try again.');
    }
    setReading(false);
  }

  function paste(text: string) {
    const grid = parseDelimited(text);
    take('Pasted rows', { sheets: ['List'], grid: () => grid }, 'List');
  }

  async function checkPlan() {
    if (checking) return;
    setChecking(true);
    const me = await syncController()
      .me()
      .catch(() => null);
    setChecking(false);
    // The sheet is a window of its own and would hide the message.
    setUpgrade(false);
    if (!me) Alert.alert('Could not check', 'Check your internet connection and try again.');
    else if (!isPaid(me.plan)) Alert.alert('Still on Starter', 'Your account does not have Professional yet.');
  }

  /** Rows with an empty cell or text that is too long are asked about once, before hundreds of pages are made. */
  async function goodToGo() {
    const chosen = new Set(rows);
    const bad = (issues ?? []).filter((issue) => chosen.has(issue.row) && isSerious(issue));
    if (!bad.length) return true;
    const lines = bad.slice(0, 4).map((issue) => `Row ${issue.row + 1}: ${issueText(issue)}`);
    if (bad.length > 4) lines.push(`and ${bad.length - 4} more`);
    return confirm({ title: `${plural(bad.length, 'row')} ${bad.length === 1 ? 'needs' : 'need'} a look`, message: lines.join('\n'), confirmLabel: 'Make the pages anyway', cancelLabel: 'Go back' });
  }

  async function make(what: 'pdf' | 'print') {
    if (!plan || !rows.length || busy || !(await goodToGo())) return;
    const work: Stop = { stopped: false };
    stop.current = work;
    setBusy({ what, done: 0, total });
    const title = doc.name || 'Design';
    try {
      const made = await makeBulkPdf({ plan, sheets, rows, stop: work, upright: what === 'pdf', onProgress: (done, all) => setBusy({ what, done, total: all }) });
      if (made && what === 'print') {
        // Not kept in Recents: it holds the whole list.
        openPreview({ title, kind: 'canvas', uri: made.uri, mimeType: 'application/pdf', pageCount: made.pages, officialMeta: officialMetaOf(doc), ...(made.photos ? { preset: { content: 'photo' as const } } : {}) }, false);
      } else if (made) {
        await sharePdf(made.uri, title);
        if (free) setUpgrade(true);
      }
    } catch (error) {
      if (!work.stopped) showError('The pages could not be made', error);
    }
    setBusy(null);
  }

  function go(to: Step) {
    if (busy) return;
    setPicked(null);
    setStep(to);
  }
  function back() {
    if (busy) stop.current.stopped = true;
    else if (picked) setPicked(null);
    else if (step > 1) go((step - 1) as Step);
    else if (router.canGoBack()) router.back();
    else router.replace('/canvas' as Href);
  }

  const canNext = step === 1 ? count > 0 : step === 2 ? slots.length > 0 : rows.length > 0;
  const footer = busy ? (
    <View style={styles.busy} accessibilityLiveRegion="polite">
      <ThemedText type="smallBold">
        {busy.what === 'pdf' ? 'Writing the PDF' : 'Getting the pages ready'}: {busy.done} of {busy.total}
      </ThemedText>
      <View style={styles.track}>
        <View style={[styles.bar, { width: `${Math.round((busy.done / Math.max(1, busy.total)) * 100)}%` }]} />
      </View>
      <PrimaryButton label="Cancel" variant="secondary" onPress={back} />
    </View>
  ) : step === 4 ? (
    <View style={styles.footRow}>
      <PrimaryButton label="Share PDF" icon="share-social" variant="secondary" compact disabled={!rows.length} onPress={() => void make('pdf')} style={styles.flex} />
      <PrimaryButton label={`Print ${plural(total, 'page')}`} icon="print" compact disabled={!rows.length} onPress={() => void make('print')} style={styles.flex} />
    </View>
  ) : (
    <PrimaryButton label={step === 1 ? 'Next: match' : step === 2 ? 'Next: check' : 'Next: print'} disabled={!canNext} onPress={() => go((step + 1) as Step)} />
  );

  return (
    <Screen title="Fill from a list" tabBar={false} scroll={false} onBack={back} footer={footer}>
      <View style={styles.steps}>
        {STEPS.map(({ n, label }) => {
          const off = !!busy || (n > 1 && !count) || (n > 2 && !slots.length);
          return (
            <Pressable key={n} accessibilityRole="tab" accessibilityState={{ selected: step === n, disabled: off }} disabled={off} onPress={() => go(n)} style={[styles.step, n <= step && styles.stepOn]}>
              <Text numberOfLines={1} style={[styles.stepText, n === step && styles.stepTextOn]}>
                {n} {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {step === 1 ? (
        <ListStep source={source} table={table} reading={reading} onFile={() => void pickFile()} onPaste={paste} onSheet={(sheet) => source && take(source.name, source.file, sheet)} onHeading={(headingRow) => source && accept({ ...source, headingRow })} onClear={() => setSource(null)} />
      ) : (
        <View style={styles.flex}>
          <DesignPane
            design={design}
            shown={shown}
            provider={provider}
            page={shownPage}
            onPage={(next) => {
              setPage(next);
              setPicked(null);
            }}
            slots={slots}
            picking={step === 2}
            picked={picked?.elId ?? ''}
            onPick={(elId) => {
              const own = slots.filter((s) => s.elId === elId);
              setPicked({ elId, start: own[0]?.start ?? 0, end: own[0]?.end ?? 0, whole: own.length === 1 ? own[0].whole : own.length === 0 && tokensOf(textOf(design, shownPage, elId)).length < 2 });
            }}
            row={shownRow}
            count={count}
            name={plan ? rowName(plan, shownRow) : ''}
            onRow={setRow}
          />
          <ScrollView style={styles.flex} contentContainerStyle={styles.panel} keyboardShouldPersistTaps="handled">
            {step === 2 && table ? (
              <MatchPanel
                design={design}
                page={shownPage}
                table={table}
                slots={slots}
                sample={table.rows[shownRow] ?? []}
                picked={picked}
                onPicked={setPicked}
                onSlots={setSlots}
                onShow={(slot) => {
                  setPage(slot.page);
                  setPicked({ elId: slot.elId, start: slot.start, end: slot.end, whole: slot.whole });
                }}
              />
            ) : null}
            {step >= 3 ? (
              <View style={styles.box}>
                <ThemedText type="smallBold">Rows to print</ThemedText>
                {free ? (
                  <>
                    <ThemedText type="small">
                      First {FREE_ROWS} rows of {count}. Starter makes {FREE_ROWS} pages, so you can see how they come out.
                    </ThemedText>
                    <Pressable accessibilityRole="button" onPress={() => setUpgrade(true)} style={({ pressed }) => [styles.allRows, pressed && styles.pressed]}>
                      <Text style={styles.colName}>All {count} rows</Text>
                      <PlusTag />
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Segmented<'all' | 'some'>
                      value={which}
                      options={[
                        { key: 'all', label: `All ${count} rows` },
                        { key: 'some', label: 'Some rows' },
                      ]}
                      onChange={setWhich}
                    />
                    {which === 'some' ? (
                      <>
                        <TextInput value={range} onChangeText={setRange} placeholder="1-10, 25" placeholderTextColor={Colors.light.muted} keyboardType="numbers-and-punctuation" accessibilityLabel="Row numbers" style={styles.input} />
                        <ThemedText type="caption" themeColor="textSecondary">
                          {rows.length ? plural(rows.length, 'row') : 'No rows with these numbers'}
                        </ThemedText>
                      </>
                    ) : null}
                  </>
                )}
              </View>
            ) : null}
            {step === 3 && plan ? <IssueList issues={issues} plan={plan} current={shownRow} onRow={setRow} /> : null}
            {step === 4 ? (
              <View style={styles.box}>
                {perSheet > 1 ? (
                  <>
                    <ThemedText type="smallBold">On the A4 sheet</ThemedText>
                    <Segmented<'many' | 'one'>
                      value={many ? 'many' : 'one'}
                      options={[
                        { key: 'many', label: `${perSheet} on a sheet` },
                        { key: 'one', label: 'One on a sheet' },
                      ]}
                      onChange={(value) => setMany(value === 'many')}
                    />
                    {many && design.pages.length > 1 ? (
                      <ThemedText type="caption" themeColor="textSecondary">
                        Fronts come on one sheet and backs on the next.
                      </ThemedText>
                    ) : null}
                  </>
                ) : null}
                <ThemedText type="smallBold">
                  {plural(rows.length, 'row')} {rows.length === 1 ? 'makes' : 'make'} {plural(total, 'A4 page')}
                </ThemedText>
              </View>
            ) : null}
          </ScrollView>
        </View>
      )}
      <UpgradeSheet
        tpl={upgrade ? { label: 'Fill from a list' } : null}
        title={`Print all ${count} rows with Professional`}
        text={`Starter fills the first ${FREE_ROWS} rows. Professional makes a page for every name in your list.`}
        noun="feature"
        signedIn={sync.configured && sync.mode === 'cloud' && !!sync.user}
        checking={checking}
        onClose={() => setUpgrade(false)}
        onSignIn={() => {
          setUpgrade(false);
          router.push('/auth' as Href);
        }}
        onCheck={() => void checkPlan()}
      />
    </Screen>
  );
}

/* ------------------------------------------------------------------ 1. the list */

function ListStep({
  source,
  table,
  reading,
  onFile,
  onPaste,
  onSheet,
  onHeading,
  onClear,
}: {
  source: Source | null;
  table: ListTable | null;
  reading: boolean;
  onFile: () => void;
  onPaste: (text: string) => void;
  onSheet: (sheet: string) => void;
  onHeading: (row: number) => void;
  onClear: () => void;
}) {
  const [pasted, setPasted] = useState('');
  if (!source || !table) {
    return (
      <ScrollView style={styles.flex} contentContainerStyle={styles.panel} keyboardShouldPersistTaps="handled">
        <ThemedText>One design and a list make a page for every row: each certificate, card or label with its own name, class and date.</ThemedText>
        <PrimaryButton label={reading ? 'Opening…' : 'Choose an Excel or CSV file'} icon="docSheet" disabled={reading} onPress={onFile} />
        <ThemedText type="smallBold">Or paste rows copied from a sheet</ThemedText>
        <TextInput multiline value={pasted} onChangeText={setPasted} placeholder="Hold here and choose Paste" placeholderTextColor={Colors.light.muted} accessibilityLabel="Paste rows" style={[styles.input, styles.pasteBox]} />
        <PrimaryButton label="Use these rows" variant="secondary" disabled={!pasted.trim()} onPress={() => onPaste(pasted)} />
        <ThemedText type="caption" themeColor="textSecondary">
          Your list stays on this phone. It is not uploaded or saved.
        </ThemedText>
      </ScrollView>
    );
  }
  const headed = source.headingRow >= 0;
  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.panel}>
      <View style={styles.between}>
        <View style={styles.flex}>
          <ThemedText type="smallBold" numberOfLines={2}>
            {source.name}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {plural(table.rows.length, 'row')}, {plural(table.headings.length, 'column')}
          </ThemedText>
        </View>
        <PrimaryButton label="Change" variant="secondary" compact onPress={onClear} />
      </View>
      {source.file.sheets.length > 1 ? (
        <View style={styles.chips}>
          {source.file.sheets.map((name) => (
            <Chip key={name} label={name} on={name === source.sheet} onPress={() => onSheet(name)} />
          ))}
        </View>
      ) : null}
      <ThemedText type="smallBold">Is the first row headings?</ThemedText>
      <Segmented<'yes' | 'no'>
        value={headed ? 'yes' : 'no'}
        options={[
          { key: 'yes', label: 'Yes, headings' },
          { key: 'no', label: 'No, it is a name' },
        ]}
        onChange={(value) => onHeading(value === 'yes' ? 0 : -1)}
      />
      {headed && source.grid.length > 2 ? (
        <View style={styles.between}>
          <ThemedText type="small" style={styles.flex}>
            Headings are in row {source.headingRow + 1}
          </ThemedText>
          <ToolButton icon="remove" accessibilityLabel="One row up" disabled={source.headingRow === 0} onPress={() => onHeading(source.headingRow - 1)} />
          <ToolButton icon="add" accessibilityLabel="One row down" disabled={source.headingRow >= Math.min(8, source.grid.length - 2)} onPress={() => onHeading(source.headingRow + 1)} />
        </View>
      ) : null}
      <ScrollView horizontal style={styles.table}>
        <View>
          <View style={[styles.tr, styles.th]}>
            {table.headings.map((heading, c) => (
              <Text key={c} numberOfLines={1} style={[styles.td, styles.tdHead]}>
                {heading}
              </Text>
            ))}
          </View>
          {table.rows.slice(0, 8).map((cells, r) => (
            <View key={r} style={styles.tr}>
              {cells.map((cell, c) => (
                <Text key={c} numberOfLines={1} style={styles.td}>
                  {cell}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {table.rows.length > 8 ? (
        <ThemedText type="caption" themeColor="textSecondary">
          and {table.rows.length - 8} more rows
        </ThemedText>
      ) : null}
      {table.cut ? <ThemedText type="small">This list is very long. The last {table.cut} rows are left out: make them in a second list.</ThemedText> : null}
    </ScrollView>
  );
}

function Chip({ label, on, used, onPress }: { label: string; on: boolean; used?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} hitSlop={3} onPress={onPress} style={[styles.chip, used && styles.chipUsed, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ the design */

function DesignPane({
  design,
  shown,
  provider,
  page,
  onPage,
  slots,
  picking,
  picked,
  onPick,
  row,
  count,
  name,
  onRow,
}: {
  design: Doc;
  shown: Doc;
  provider: ReturnType<typeof useCanvasFonts>;
  page: number;
  onPage: (page: number) => void;
  slots: Slot[];
  picking: boolean;
  picked: string;
  onPick: (elId: string) => void;
  row: number;
  count: number;
  name: string;
  onRow: (row: number) => void;
}) {
  const window = useWindowDimensions();
  const scroller = useRef<ScrollViewInstance>(null);
  const [typed, setTyped] = useState<string | null>(null);
  // The page fills the width, so its texts are big enough to tap; a tall page scrolls inside this window.
  const width = Math.min(window.width, MaxContentWidth) - PAGE_MARGIN * 2;
  const k = width / design.w;
  const room = Math.min(design.h * k, window.height * 0.36);
  const at = design.pages[page].elements.find((el) => el.id === picked);
  const top = at ? Math.max(0, at.y * k - room / 3) : null;
  useEffect(() => {
    if (top !== null) scroller.current?.scrollTo({ y: top, animated: true });
  }, [top]);
  const commit = () => {
    const n = Math.round(Number(typed));
    if (typed !== null && n >= 1 && n <= count) onRow(n - 1);
    setTyped(null);
  };
  return (
    <View>
      <ScrollView ref={scroller} style={[styles.stage, { height: room }]} nestedScrollEnabled>
        <View style={{ width, height: design.h * k }}>
          <PageCanvas doc={shown} pageIndex={page} width={width} provider={provider} />
          {picking
            ? design.pages[page].elements.filter(canFill).map((el) => (
                <Pressable
                  key={el.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: picked === el.id }}
                  accessibilityLabel={isBlankLine(el.id) ? 'Blank line' : el.type === 'code' ? (el.kind === 'qr' ? 'QR code' : 'Barcode') : contentOf(el)}
                  hitSlop={6}
                  onPress={() => onPick(el.id)}
                  style={[
                    styles.spot,
                    slots.some((s) => s.elId === el.id) && styles.spotUsed,
                    picked === el.id && styles.spotOn,
                    { left: el.x * k, top: el.y * k, width: el.w * k, height: Math.max(el.h * k, 12), transform: [{ rotate: `${el.rot}deg` }] },
                  ]}
                />
              ))
            : null}
        </View>
      </ScrollView>
      <View style={styles.rowBar}>
        <ToolButton icon="chevron-back" accessibilityLabel="Previous row" disabled={row <= 0} onPress={() => onRow(row - 1)} />
        <Text style={styles.small}>Row</Text>
        <TextInput value={typed ?? String(row + 1)} onChangeText={setTyped} onBlur={commit} onSubmitEditing={commit} keyboardType="number-pad" selectTextOnFocus accessibilityLabel="Row number" style={styles.rowInput} />
        <Text style={styles.small}>of {count}</Text>
        <Text numberOfLines={1} style={[styles.colName, styles.flex]}>
          {name}
        </Text>
        <ToolButton icon="chevron-forward" accessibilityLabel="Next row" disabled={row >= count - 1} onPress={() => onRow(row + 1)} />
      </View>
      {design.pages.length > 1 ? <Segmented<string> value={String(page)} options={design.pages.map((_, i) => ({ key: String(i), label: `Page ${i + 1}` }))} onChange={(value) => onPage(Number(value))} /> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ 2. matching */

function MatchPanel({
  design,
  page,
  table,
  slots,
  sample,
  picked,
  onPicked,
  onSlots,
  onShow,
}: {
  design: Doc;
  page: number;
  table: ListTable;
  slots: Slot[];
  sample: string[];
  picked: Picked | null;
  onPicked: (picked: Picked | null) => void;
  onSlots: (slots: Slot[]) => void;
  onShow: (slot: Slot) => void;
}) {
  const el = picked ? design.pages[page].elements.find((e) => e.id === picked.elId) : undefined;
  if (!picked || !el || !canFill(el)) {
    const used = new Set(slots.map((s) => s.col));
    const unused = table.headings.filter((_, c) => !used.has(c));
    return (
      <View style={styles.box}>
        <ThemedText type="smallBold">{slots.length ? 'What changes on each page' : 'Nothing is matched yet'}</ThemedText>
        {slots.map((slot) => {
          const text = textOf(design, slot.page, slot.elId);
          const code = design.pages[slot.page].elements.find((e) => e.id === slot.elId)?.type === 'code';
          return (
            <View key={slot.id} style={styles.slot}>
              <Pressable accessibilityRole="button" onPress={() => onShow(slot)} style={styles.slotMain}>
                <Text numberOfLines={1} style={[styles.small, styles.flex]}>
                  {code ? 'Code' : text ? text.slice(slot.start, slot.end) : 'Blank line'}
                </Text>
                <Text numberOfLines={1} style={[styles.colName, styles.flex, styles.green]}>
                  {table.headings[slot.col]}
                </Text>
              </Pressable>
              <ToolButton icon="close" accessibilityLabel={`Do not fill ${table.headings[slot.col]}`} onPress={() => onSlots(slots.filter((s) => s.id !== slot.id))} />
            </View>
          );
        })}
        <ThemedText type="caption" themeColor="textSecondary">
          Tap a text, QR code or barcode on the design, then choose its column.
        </ThemedText>
        {unused.length ? (
          <ThemedText type="caption" themeColor="textSecondary">
            Not used: {unused.join(', ')}
          </ThemedText>
        ) : null}
      </View>
    );
  }
  const text = contentOf(el);
  const tokens = el.type === 'text' ? tokensOf(text) : [];
  const own = slots.filter((s) => s.elId === el.id);
  const chosen = picked.whole || picked.end > picked.start || el.type === 'code' || !text;
  const current = own.find((s) => (picked.whole ? s.whole : !s.whole && s.start === picked.start && s.end === picked.end));
  const words = (picked.whole ? text : text.slice(picked.start, picked.end)).replace(/\s+/g, ' ').slice(0, 60);
  const tap = (start: number, end: number) => {
    const slot = own.find((s) => !s.whole && s.start < end && s.end > start);
    if (slot) onPicked({ elId: el.id, start: slot.start, end: slot.end, whole: false });
    // A second word next to the first makes one part of both: "Riya", then "Sharma".
    else if (!picked.whole && picked.end > picked.start && !current && (start < picked.start || end > picked.end)) onPicked({ elId: el.id, start: Math.min(start, picked.start), end: Math.max(end, picked.end), whole: false });
    else onPicked({ elId: el.id, start, end, whole: false });
  };
  const choose = (col: number) => onSlots(putSlot(slots, { page, elId: el.id, start: picked.whole ? 0 : picked.start, end: picked.whole ? text.length : picked.end, whole: picked.whole, col }));
  return (
    <View style={styles.box}>
      <View style={styles.between}>
        <ThemedText type="smallBold" style={styles.flex}>
          {el.type === 'code' ? (el.kind === 'qr' ? 'This QR code' : 'This barcode') : text ? 'Which part changes?' : 'This blank line'}
        </ThemedText>
        <PrimaryButton label="OK" compact onPress={() => onPicked(null)} />
      </View>
      {tokens.length > 1 ? (
        <View style={styles.chips}>
          <Chip label="The whole text" on={picked.whole} onPress={() => onPicked({ elId: el.id, start: 0, end: text.length, whole: true })} />
          {tokens.map((token) => (
            <Chip key={token.start} label={token.text} on={!picked.whole && token.start < picked.end && token.end > picked.start} used={own.some((s) => s.whole || (s.start < token.end && s.end > token.start))} onPress={() => tap(token.start, token.end)} />
          ))}
        </View>
      ) : null}
      <ThemedText type="small">{!chosen ? 'First tap the words that change. Tap the next word to add it.' : words && el.type === 'text' ? `“${words}” becomes` : 'Filled with'}</ThemedText>
      {chosen ? (
        <View style={styles.cols}>
          {table.headings.map((heading, c) => (
            <Pressable key={c} accessibilityRole="radio" accessibilityState={{ checked: current?.col === c }} onPress={() => choose(c)} style={[styles.col, current?.col === c && styles.colOn]}>
              <Text numberOfLines={1} style={styles.colName}>
                {heading}
              </Text>
              <Text numberOfLines={1} style={styles.colSample}>
                {sample[c] || '(empty)'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {current ? <PrimaryButton label="Do not fill this" variant="secondary" onPress={() => onSlots(slots.filter((s) => s.id !== current.id))} /> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ 3. checking */

function IssueList({ issues, plan, current, onRow }: { issues: RowIssue[] | null; plan: FillPlan; current: number; onRow: (row: number) => void }) {
  if (!issues) return <ThemedText type="small">Checking the rows…</ThemedText>;
  if (!issues.length) {
    return (
      <View style={styles.between}>
        <AppIcon name="checkmark-circle" size={20} color={Colors.light.primary} />
        <ThemedText type="smallBold" style={styles.flex}>
          Every row fits and nothing is empty.
        </ThemedText>
      </View>
    );
  }
  const sorted = [...issues].sort((a, b) => Number(isSerious(b)) - Number(isSerious(a)) || a.row - b.row);
  const serious = issues.filter(isSerious).length;
  return (
    <View style={styles.box}>
      <ThemedText type="smallBold">{serious ? `${plural(serious, 'row')} ${serious === 1 ? 'needs' : 'need'} a look` : 'Good to print'}</ThemedText>
      {issues.length > serious ? (
        <ThemedText type="caption" themeColor="textSecondary">
          {plural(issues.length - serious, 'row')} had long text, made smaller to fit.
        </ThemedText>
      ) : null}
      {sorted.slice(0, 60).map((issue) => (
        <Pressable key={issue.row} accessibilityRole="button" onPress={() => onRow(issue.row)} style={({ pressed }) => [styles.slot, styles.issue, (pressed || issue.row === current) && styles.pressed]}>
          {isSerious(issue) ? <AppIcon name="warning" size={18} color={Colors.light.danger} /> : null}
          <View style={styles.flex}>
            <Text numberOfLines={1} style={styles.colName}>
              Row {issue.row + 1}
              {rowName(plan, issue.row) ? `, ${rowName(plan, issue.row)}` : ''}
            </Text>
            <Text style={styles.colSample}>{issueText(issue)}</Text>
          </View>
        </Pressable>
      ))}
      {sorted.length > 60 ? (
        <ThemedText type="caption" themeColor="textSecondary">
          and {sorted.length - 60} more
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { backgroundColor: Colors.light.surfaceRaised },
    steps: { flexDirection: 'row', gap: 4 },
    step: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: Colors.light.border },
    stepOn: { borderBottomColor: Colors.light.primary },
    stepText: { fontFamily: BrandFonts.medium, fontSize: 14, color: Colors.light.textSecondary },
    stepTextOn: { fontFamily: BrandFonts.bold, color: Colors.light.text },
    panel: { gap: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.four },
    box: { gap: 10 },
    between: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 11, borderRadius: 10, borderWidth: 1, borderColor: Colors.light.borderStrong, backgroundColor: Colors.light.surface },
    chipUsed: { borderColor: Colors.light.primary, borderWidth: 2 },
    chipOn: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    chipText: { fontFamily: BrandFonts.medium, fontSize: 14, color: Colors.light.text },
    chipTextOn: { fontFamily: BrandFonts.bold, color: Colors.light.onPrimary },
    input: { borderWidth: 1, borderColor: Colors.light.borderStrong, borderRadius: Radius.sm, paddingHorizontal: 14, minHeight: 48, fontSize: 16, color: Colors.light.text, backgroundColor: Colors.light.surface },
    pasteBox: { minHeight: 110, maxHeight: 180, paddingVertical: 12, textAlignVertical: 'top' },
    table: { borderWidth: 1, borderColor: Colors.light.border, borderRadius: Radius.sm, backgroundColor: Colors.light.surface },
    tr: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border },
    th: { borderTopWidth: 0, backgroundColor: Colors.light.surfaceRaised },
    td: { width: 120, paddingHorizontal: 10, paddingVertical: 9, fontSize: 14, color: Colors.light.text },
    tdHead: { fontFamily: BrandFonts.bold },
    stage: { flexGrow: 0, borderRadius: 4, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: '#FFFFFF' },
    spot: { position: 'absolute', borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(0, 100, 50, 0.5)', borderRadius: 3 },
    spotUsed: { borderStyle: 'solid', borderWidth: 2, borderColor: '#00B451', backgroundColor: 'rgba(0, 180, 81, 0.1)' },
    spotOn: { borderStyle: 'solid', borderWidth: 2, borderColor: '#00B451', backgroundColor: 'rgba(0, 180, 81, 0.28)' },
    rowBar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
    rowInput: { minWidth: 52, height: 40, paddingVertical: 0, paddingHorizontal: 8, textAlign: 'center', borderWidth: 1, borderColor: Colors.light.borderStrong, borderRadius: 10, fontSize: 15, color: Colors.light.text, backgroundColor: Colors.light.surface },
    small: { fontSize: 14, color: Colors.light.text },
    green: { color: Colors.light.primaryDark },
    slot: { flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.borderStrong },
    slotMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
    issue: { paddingVertical: 10 },
    cols: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    col: { flexBasis: '47%', flexGrow: 1, borderWidth: 1, borderColor: Colors.light.borderStrong, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, gap: 1, backgroundColor: Colors.light.surface },
    colOn: { borderColor: Colors.light.primary, borderWidth: 2, paddingHorizontal: 11, paddingVertical: 8 },
    colName: { fontFamily: BrandFonts.bold, fontSize: 14, color: Colors.light.text },
    colSample: { fontSize: 13, color: Colors.light.textSecondary },
    allRows: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderWidth: 1, borderColor: Colors.light.borderStrong, borderRadius: Radius.sm },
    footRow: { flexDirection: 'row', gap: 10 },
    busy: { gap: 10 },
    track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: Colors.light.border },
    bar: { height: 8, backgroundColor: Colors.light.primary },
  })
);
