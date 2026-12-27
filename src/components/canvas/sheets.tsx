import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { furnitureOf, PAGE_NUMBER_STYLES, type PageFurniture, type PageNumberStyle } from '@/lib/canvas/furniture';
import { isFullSheet, offPage, outsideSafe, safeInset, sheetSummary, type ExportOptions } from '@/lib/canvas/html';
import { DETAIL_FIELDS, hasDetails, type MyDetails } from '@/lib/canvas/my-details';
import { CUSTOM_LIMITS, PAGE_PRESETS } from '@/lib/canvas/pages';
import { QR_TYPES, parseQr, qrCaption, qrProblem, qrType, qrValue, type QrKind, type QrValues } from '@/lib/canvas/qr-wizard';
import type { SheetMode } from '@/lib/canvas/sheet-layout';
import { codeModel, symbologyLabel, symbologyOf } from '@/lib/canvas/code';
import type { Align, CodeEl, Doc } from '@/lib/canvas/types';
import { SYMBOLOGIES, sampleValue } from '@/lib/printables/barcodes';

import { Segmented, Text, TextInput } from './ui';

function Sheet({ visible, onClose, title, children, keyboard }: { visible: boolean; onClose: () => void; title: string; children: ReactNode; keyboard?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : keyboard ? 'padding' : undefined} style={styles.fill}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.scrim} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
          <View style={styles.grab} />
          <ThemedText type="subheading" style={styles.title}>
            {title}
          </ThemedText>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Edit what a text box says. Type Hindi or English; the box grows to fit. */
export function TextSheet({ visible, value, onDone, onClose }: { visible: boolean; value: string; onDone: (text: string) => void; onClose: () => void }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(visible);
  if (seen !== visible) {
    setSeen(visible);
    if (visible) setText(value);
  }
  return (
    <Sheet visible={visible} onClose={onClose} title="Edit text" keyboard>
      <TextInput
        autoFocus
        multiline
        value={text}
        onChangeText={setText}
        placeholder="Type here…"
        placeholderTextColor={Colors.light.muted}
        style={styles.textInput}
        textAlignVertical="top"
        accessibilityLabel="Text"
      />
      <PrimaryButton label="Done" icon="checkmark" onPress={() => onDone(text)} />
    </Sheet>
  );
}

/** What a QR code or barcode says, with a live check that it can be drawn. */
export function CodeSheet({ visible, code, onDone, onClose, onWizard }: { visible: boolean; code: CodeEl | null; onDone: (value: string) => void; onClose: () => void; onWizard?: () => void }) {
  const [text, setText] = useState(code?.value ?? '');
  const [seen, setSeen] = useState(visible);
  if (seen !== visible) {
    setSeen(visible);
    if (visible) setText(code?.value ?? '');
  }
  const kind = code?.kind ?? 'qr';
  const symbology = code ? symbologyOf(code) : 'code39';
  const model = code ? codeModel({ ...code, value: text }) : null;
  const error = model && !model.ok ? model.error : null;
  const hint = kind === 'qr' ? 'A link, phone number, UPI id or any text.' : SYMBOLOGIES.find((s) => s.key === symbology)?.hint;
  return (
    <Sheet visible={visible} onClose={onClose} title={kind === 'qr' ? 'QR code says' : `${symbologyLabel(symbology)} says`} keyboard>
      <TextInput
        autoFocus
        value={text}
        onChangeText={setText}
        autoCapitalize={kind === 'barcode' && symbology === 'code39' ? 'characters' : 'none'}
        autoCorrect={false}
        keyboardType={kind === 'barcode' && (symbology === 'ean13' || symbology === 'upca') ? 'number-pad' : 'default'}
        placeholder={kind === 'qr' ? 'A link, phone number or any text' : sampleValue(symbology)}
        placeholderTextColor={Colors.light.muted}
        style={[styles.input, error ? styles.inputBad : null]}
        accessibilityLabel="Code content"
      />
      {error ? (
        <ThemedText type="caption" style={{ color: Colors.light.danger }}>
          {error}
        </ThemedText>
      ) : (
        <ThemedText type="caption" themeColor="textSecondary">
          {hint}
        </ThemedText>
      )}
      {kind === 'qr' && onWizard ? <PrimaryButton label="UPI, WhatsApp, Wi-Fi, contact…" icon="sparkles" variant="secondary" onPress={onWizard} /> : null}
      <PrimaryButton label="Done" icon="checkmark" disabled={!!error || !text.trim()} onPress={() => onDone(text)} />
    </Sheet>
  );
}

export function NameSheet({ visible, value, onDone, onClose }: { visible: boolean; value: string; onDone: (name: string) => void; onClose: () => void }) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(visible);
  if (seen !== visible) {
    setSeen(visible);
    if (visible) setText(value);
  }
  return (
    <Sheet visible={visible} onClose={onClose} title="Name this design" keyboard>
      <TextInput autoFocus value={text} onChangeText={setText} placeholder="Untitled design" placeholderTextColor={Colors.light.muted} style={styles.input} accessibilityLabel="Design name" onSubmitEditing={() => onDone(text)} />
      <PrimaryButton label="Save name" icon="checkmark" onPress={() => onDone(text)} />
    </Sheet>
  );
}

/** Change the page size; the design is scaled to match. */
export function SizeSheet({ visible, doc, onDone, onClose }: { visible: boolean; doc: Doc; onDone: (w: number, h: number, presetId: string, keepSizes: boolean) => void; onClose: () => void }) {
  const [how, setHow] = useState<'scale' | 'keep'>('scale');
  const keep = how === 'keep';
  const [w, setW] = useState(String(Math.round(doc.w)));
  const [h, setH] = useState(String(Math.round(doc.h)));
  const [seen, setSeen] = useState(visible);
  if (seen !== visible) {
    setSeen(visible);
    if (visible) {
      setW(String(Math.round(doc.w)));
      setH(String(Math.round(doc.h)));
    }
  }
  const cw = Math.min(CUSTOM_LIMITS.max, Math.max(CUSTOM_LIMITS.min, Number(w) || doc.w));
  const ch = Math.min(CUSTOM_LIMITS.max, Math.max(CUSTOM_LIMITS.min, Number(h) || doc.h));
  return (
    <Sheet visible={visible} onClose={onClose} title="Page size" keyboard>
      {doc.pages.some((page) => page.elements.length > 0) ? (
        <Segmented<'scale' | 'keep'>
          value={how}
          options={[
            { key: 'scale', label: 'Scale the design' },
            { key: 'keep', label: 'Keep sizes' },
          ]}
          onChange={setHow}
        />
      ) : null}
      <ScrollView style={styles.sizeList} contentContainerStyle={styles.sizeGrid}>
        {PAGE_PRESETS.map((preset) => (
          <Pressable key={preset.id} accessibilityRole="button" onPress={() => onDone(preset.w, preset.h, preset.id, keep)} style={[styles.preset, preset.id === doc.presetId && styles.presetOn]}>
            <Text style={styles.presetName}>{preset.label}</Text>
            <Text style={styles.presetSize}>
              {preset.w} × {preset.h} mm
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.customRow}>
        <TextInput value={w} onChangeText={setW} keyboardType="number-pad" style={[styles.input, styles.dim]} accessibilityLabel="Width in mm" />
        <Ionicons name="close" size={16} color={Colors.light.muted} />
        <TextInput value={h} onChangeText={setH} keyboardType="number-pad" style={[styles.input, styles.dim]} accessibilityLabel="Height in mm" />
        <ThemedText type="small" themeColor="textSecondary">
          mm
        </ThemedText>
      </View>
      <PrimaryButton label={`Use ${cw} × ${ch} mm`} icon="resize" onPress={() => onDone(cw, ch, 'custom', keep)} />
    </Sheet>
  );
}

export type PrintChoice = ExportOptions & { scope: 'all' | 'page'; edge: boolean };

/** How the design is laid on the A4 sheet. */
export function PrintSheet({ visible, doc, choice, onChange, onPrint, onClose, onShow }: { visible: boolean; doc: Doc; choice: PrintChoice; onChange: (choice: PrintChoice) => void; onPrint: () => void; onClose: () => void; onShow: (page: number, id: string) => void }) {
  const full = isFullSheet(doc);
  const margin = choice.edge ? 4 : 8;
  const small = doc.w < 200 && doc.h < 280;
  const sheets = choice.scope === 'all' ? doc.pages.length : 1;
  const summary = sheetSummary(doc, { ...choice, margin }, sheets);
  const outside = choice.mode === 'actual' ? outsideSafe(doc) : [];
  const past = choice.mode === 'actual' ? [] : offPage(doc);
  const modes: { key: SheetMode; label: string }[] = full
    ? [
        { key: 'actual', label: 'Actual size' },
        { key: 'center', label: 'Fit margins' },
        { key: 'copies', label: '2 or 4 per sheet' },
      ]
    : [
        { key: 'center', label: 'One, real size' },
        { key: 'repeat', label: small ? 'Fill the sheet' : 'Repeat' },
        { key: 'copies', label: '2 or 4' },
        { key: 'fit', label: 'Biggest' },
      ];
  return (
    <Sheet visible={visible} onClose={onClose} title="Print on A4">
      <ScrollView style={styles.printScroll} contentContainerStyle={styles.printBody}>
        <ThemedText type="caption" themeColor="textSecondary">
          Your design is {Math.round(doc.w)} × {Math.round(doc.h)} mm. The printer prints black on white: dark colours print solid, pale colours may not show.
        </ThemedText>
        <Segmented<SheetMode> value={choice.mode} options={modes} onChange={(mode) => onChange({ ...choice, mode, cutMarks: mode === 'actual' ? false : choice.cutMarks })} />
        {choice.mode === 'actual' ? (
          <ThemedText type="caption" themeColor="textSecondary">
            Prints at exactly 100%. The printer cannot reach the last few mm of the paper, so keep things inside the dashed line.
          </ThemedText>
        ) : null}
        {choice.mode === 'center' && full ? (
          <ThemedText type="caption" themeColor="textSecondary">
            Shrunk a little so nothing at the edges is cut.
          </ThemedText>
        ) : null}
        {choice.mode === 'copies' ? (
          <Segmented<string>
            value={String(choice.copies ?? 2)}
            options={[
              { key: '2', label: '2 per sheet' },
              { key: '4', label: '4 per sheet' },
            ]}
            onChange={(n) => onChange({ ...choice, copies: Number(n) })}
          />
        ) : null}
        {past.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => onShow(past[0].page, past[0].id)}>
            <ThemedText type="caption" style={{ color: Colors.light.danger, textDecorationLine: 'underline' }}>
              {past.length === 1 ? 'Something runs' : `${past.length} things run`} past the edge of the page and will be cut there. Tap to show it.
            </ThemedText>
          </Pressable>
        ) : null}
        {outside.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => onShow(outside[0].page, outside[0].id)}>
            <ThemedText type="caption" style={{ color: Colors.light.danger, textDecorationLine: 'underline' }}>
              {outside.length === 1 ? 'Something is' : `${outside.length} things are`} closer than {safeInset(doc)} mm to the edge and may be cut. Tap to show it, or choose “Fit margins”.
            </ThemedText>
          </Pressable>
        ) : null}
        {doc.pages.length > 1 ? (
          <Segmented<'all' | 'page'>
            value={choice.scope}
            options={[
              { key: 'all', label: `All ${doc.pages.length} pages` },
              { key: 'page', label: 'This page' },
            ]}
            onChange={(scope) => onChange({ ...choice, scope })}
          />
        ) : null}
        <View style={styles.toggles}>
          {choice.mode !== 'actual' ? <Toggle label="Cut marks" value={choice.cutMarks} onChange={(cutMarks) => onChange({ ...choice, cutMarks })} /> : null}
          {choice.mode !== 'actual' ? <Toggle label="Smaller margins (4 mm)" value={choice.edge} onChange={(edge) => onChange({ ...choice, edge })} /> : null}
        </View>
        <ThemedText type="smallBold">{summary}</ThemedText>
      </ScrollView>
      <PrimaryButton label="Preview & print" icon="print" onPress={onPrint} />
    </Sheet>
  );
}

/** The QR wizard: a small form per kind builds what the code says. */
export function QrSheet({ visible, initial, onDone, onClose }: { visible: boolean; initial: string; onDone: (value: string, caption: string) => void; onClose: () => void }) {
  const [kind, setKind] = useState<QrKind>('upi');
  const [values, setValues] = useState<QrValues>({});
  const [tried, setTried] = useState(false);
  const [caption, setCaption] = useState(true);
  const [seen, setSeen] = useState(false);
  if (seen !== visible) {
    setSeen(visible);
    if (visible) {
      const start = initial ? parseQr(initial) : { kind: 'upi' as QrKind, values: {} };
      setKind(start.kind);
      setValues(start.values);
      setTried(false);
    }
  }
  const type = qrType(kind);
  const problem = qrProblem(kind, values);
  return (
    <Sheet visible={visible} onClose={onClose} title={initial ? 'QR wizard' : 'Add a QR code'} keyboard>
      <ScrollView style={styles.formScroll} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <View style={styles.chips}>
          {QR_TYPES.map((t) => (
            <Pressable key={t.kind} accessibilityRole="radio" accessibilityState={{ selected: t.kind === kind }} onPress={() => setKind(t.kind)} style={[styles.chip, t.kind === kind && styles.chipOn]}>
              <Text style={[styles.chipText, t.kind === kind && styles.chipTextOn]}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
        <ThemedText type="caption" themeColor="textSecondary">
          {type.hint}
        </ThemedText>
        {type.fields.map((field) =>
          field.options ? (
            <Segmented key={field.key} value={values[field.key] || field.options[0].key} options={field.options} onChange={(v) => setValues({ ...values, [field.key]: v })} />
          ) : (
            <View key={field.key} style={styles.fieldBox}>
              <Text style={styles.fieldLabel}>
                {field.label}
                {field.optional ? ' (optional)' : ''}
              </Text>
              <TextInput
                value={values[field.key] ?? ''}
                onChangeText={(v) => setValues({ ...values, [field.key]: v })}
                placeholder={field.placeholder}
                placeholderTextColor={Colors.light.muted}
                autoCapitalize={field.input === 'email' || field.input === 'url' ? 'none' : 'sentences'}
                autoCorrect={false}
                keyboardType={field.input === 'tel' ? 'phone-pad' : field.input === 'decimal' ? 'decimal-pad' : field.input === 'email' ? 'email-address' : field.input === 'url' ? 'url' : 'default'}
                style={styles.input}
                accessibilityLabel={field.label}
              />
            </View>
          )
        )}
        {!initial ? <Toggle label="Print a line under it (“Scan to pay ₹250”)" value={caption} onChange={setCaption} /> : null}
        {tried && problem ? (
          <ThemedText type="caption" style={{ color: Colors.light.danger }}>
            {problem}
          </ThemedText>
        ) : null}
      </ScrollView>
      <PrimaryButton
        label={initial ? 'Update the code' : 'Add the QR code'}
        icon="qr-code"
        onPress={() => {
          setTried(true);
          if (!problem) onDone(qrValue(kind, values), caption && !initial ? qrCaption(kind, values) : '');
        }}
      />
    </Sheet>
  );
}

const ALIGNS: { key: Align; label: string }[] = [
  { key: 'left', label: 'Left' },
  { key: 'center', label: 'Centre' },
  { key: 'right', label: 'Right' },
];

/** Header, footer and page numbers, on every page. */
export function FurnitureSheet({ visible, doc, onChange, onClose }: { visible: boolean; doc: Doc; onChange: (patch: Partial<PageFurniture>) => void; onClose: () => void }) {
  const f = furnitureOf(doc);
  return (
    <Sheet visible={visible} onClose={onClose} title="Header, footer & page numbers" keyboard>
      <ScrollView style={styles.formScroll} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <View style={styles.fieldBox}>
          <Text style={styles.fieldLabel}>Header</Text>
          <TextInput value={f.header} onChangeText={(header) => onChange({ header })} placeholder="e.g. Office of the District Collector" placeholderTextColor={Colors.light.muted} style={styles.input} accessibilityLabel="Header" />
        </View>
        <View style={styles.fieldBox}>
          <Text style={styles.fieldLabel}>Footer</Text>
          <TextInput value={f.footer} onChangeText={(footer) => onChange({ footer })} placeholder="e.g. Ref. no. 123/2026" placeholderTextColor={Colors.light.muted} style={styles.input} accessibilityLabel="Footer" />
        </View>
        <Text style={styles.fieldLabel}>Page numbers</Text>
        <Segmented<PageNumberStyle> value={f.numbers} options={PAGE_NUMBER_STYLES} onChange={(numbers) => onChange({ numbers })} />
        {f.numbers !== 'none' ? <Segmented<Align> value={f.numbersAt} options={ALIGNS} onChange={(numbersAt) => onChange({ numbersAt })} /> : null}
        {f.header || f.footer ? (
          <>
            <Text style={styles.fieldLabel}>Header and footer position</Text>
            <Segmented<Align> value={f.align} options={ALIGNS} onChange={(align) => onChange({ align })} />
          </>
        ) : null}
        <Toggle label="Thin line under the header and over the footer" value={f.rule} onChange={(rule) => onChange({ rule })} />
        <Toggle label="Not on the first page (cover)" value={f.skipFirst} onChange={(skipFirst) => onChange({ skipFirst })} />
      </ScrollView>
      <PrimaryButton label="Done" icon="checkmark" onPress={onClose} />
    </Sheet>
  );
}

/** "My details": typed once, written into the design's blanks with one tap. */
export function MyDetailsSheet({ visible, initial, onFill, onSave, onClose }: { visible: boolean; initial: MyDetails; onFill: (details: MyDetails) => void; onSave: (details: MyDetails) => void; onClose: () => void }) {
  const [details, setDetails] = useState<MyDetails>(initial);
  const [seen, setSeen] = useState(false);
  if (seen !== visible) {
    setSeen(visible);
    if (visible) setDetails(initial);
  }
  return (
    <Sheet visible={visible} onClose={onClose} title="My details" keyboard>
      <ScrollView style={styles.formScroll} contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
        <ThemedText type="caption" themeColor="textSecondary">
          Type these once. “Fill” writes them into this design’s blanks (Name: ____, Designation: ____, Office, Phone, Date…). They stay on this phone.
        </ThemedText>
        {DETAIL_FIELDS.map((field) => (
          <View key={field.key} style={styles.fieldBox}>
            <Text style={styles.fieldLabel}>{field.label}</Text>
            <TextInput
              value={details[field.key]}
              onChangeText={(v) => setDetails({ ...details, [field.key]: v })}
              placeholder={field.placeholder}
              placeholderTextColor={Colors.light.muted}
              keyboardType={field.key === 'phone' ? 'phone-pad' : field.key === 'email' ? 'email-address' : 'default'}
              autoCapitalize={field.key === 'email' ? 'none' : 'words'}
              style={styles.input}
              accessibilityLabel={field.label}
            />
          </View>
        ))}
      </ScrollView>
      <View style={styles.buttonRow}>
        <View style={styles.flex}>
          <PrimaryButton label="Just save" variant="secondary" onPress={() => onSave(details)} />
        </View>
        <View style={styles.flex}>
          <PrimaryButton label="Fill" icon="checkmark" disabled={!hasDetails(details)} onPress={() => onFill(details)} />
        </View>
      </View>
    </Sheet>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.toggle}>
      <Ionicons name={value ? 'checkbox' : 'square-outline'} size={22} color={value ? Colors.light.primaryInk : Colors.light.muted} />
      <Text style={styles.toggleText}>{label}</Text>
    </Pressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    fill: { flex: 1, justifyContent: 'flex-end' },
    scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.4)' },
    sheet: { backgroundColor: Colors.light.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.three, gap: Spacing.three, maxHeight: '88%' },
    grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.light.borderStrong },
    title: { marginBottom: 2 },
    textInput: { minHeight: 120, maxHeight: 220, borderRadius: Radius.md, padding: Spacing.three, backgroundColor: Colors.light.surfaceRaised, color: Colors.light.text, fontFamily: BrandFonts.regular, fontSize: 17, borderWidth: 1, borderColor: Colors.light.border },
    inputBad: { borderColor: Colors.light.danger },
    input: { minHeight: 48, borderRadius: Radius.md, paddingHorizontal: Spacing.three, backgroundColor: Colors.light.surfaceRaised, color: Colors.light.text, fontFamily: BrandFonts.regular, fontSize: 16, borderWidth: 1, borderColor: Colors.light.border },
    dim: { flex: 1, textAlign: 'center' },
    customRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sizeList: { maxHeight: 300 },
    sizeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    preset: { width: '48%', padding: 12, borderRadius: Radius.sm, backgroundColor: Colors.light.surfaceRaised, borderWidth: 2, borderColor: 'transparent' },
    presetOn: { borderColor: Colors.light.primary },
    presetName: { fontFamily: BrandFonts.semibold, fontSize: 14, color: Colors.light.text },
    presetSize: { fontFamily: BrandFonts.regular, fontSize: 12, color: Colors.light.textSecondary },
    toggles: { gap: 4 },
    printScroll: { flexGrow: 0 },
    printBody: { gap: Spacing.three },
    formScroll: { flexGrow: 0, maxHeight: 460 },
    form: { gap: Spacing.two, paddingBottom: Spacing.two },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: Radius.pill, backgroundColor: Colors.light.surfaceRaised },
    chipOn: { backgroundColor: Colors.light.primaryInk },
    chipText: { fontFamily: BrandFonts.medium, fontSize: 13, color: Colors.light.text },
    chipTextOn: { color: Colors.light.onPrimary },
    fieldBox: { gap: 4 },
    fieldLabel: { fontFamily: BrandFonts.semibold, fontSize: 13, color: Colors.light.textSecondary },
    buttonRow: { flexDirection: 'row', gap: Spacing.two },
    flex: { flex: 1 },
    toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
    toggleText: { fontFamily: BrandFonts.medium, fontSize: 14, color: Colors.light.text },
  })
);
