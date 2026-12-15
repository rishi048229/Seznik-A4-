import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/primary-button';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import { printableBox } from '@/lib/documents/html';
import type { ExportOptions } from '@/lib/canvas/html';
import { CUSTOM_LIMITS, PAGE_PRESETS } from '@/lib/canvas/pages';
import { layoutOnSheet, type SheetMode } from '@/lib/canvas/sheet-layout';
import { codeModel, symbologyLabel, symbologyOf } from '@/lib/canvas/code';
import type { CodeEl, Doc } from '@/lib/canvas/types';
import { SYMBOLOGIES, sampleValue } from '@/lib/printables/barcodes';

import { Segmented } from './ui';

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
export function CodeSheet({ visible, code, onDone, onClose }: { visible: boolean; code: CodeEl | null; onDone: (value: string) => void; onClose: () => void }) {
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
export function SizeSheet({ visible, doc, onDone, onClose }: { visible: boolean; doc: Doc; onDone: (w: number, h: number, presetId: string) => void; onClose: () => void }) {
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
      <ScrollView style={styles.sizeList} contentContainerStyle={styles.sizeGrid}>
        {PAGE_PRESETS.map((preset) => (
          <Pressable key={preset.id} accessibilityRole="button" onPress={() => onDone(preset.w, preset.h, preset.id)} style={[styles.preset, preset.id === doc.presetId && styles.presetOn]}>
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
      <PrimaryButton label={`Use ${cw} × ${ch} mm`} icon="resize" onPress={() => onDone(cw, ch, 'custom')} />
    </Sheet>
  );
}

export type PrintChoice = ExportOptions & { scope: 'all' | 'page'; edge: boolean };

/** How the design is laid on the A4 sheet. */
export function PrintSheet({ visible, doc, choice, onChange, onPrint, onClose }: { visible: boolean; doc: Doc; choice: PrintChoice; onChange: (choice: PrintChoice) => void; onPrint: () => void; onClose: () => void }) {
  const margin = choice.edge ? 4 : 8;
  const layout = layoutOnSheet(doc.w, doc.h, { box: printableBox(margin), mode: choice.mode, gap: choice.cutMarks ? 5 : 3 });
  const small = doc.w < 200 && doc.h < 280;
  const sheets = choice.scope === 'all' ? doc.pages.length : 1;
  const perSheet = layout.cells.length;
  const summary =
    choice.mode === 'repeat'
      ? `${perSheet} per sheet${layout.turned ? ', turned to fit' : ''} · ${sheets} sheet${sheets > 1 ? 's' : ''}`
      : `${Math.round(layout.scale * 100)}% of real size${layout.turned ? ', turned on the sheet' : ''} · ${sheets} sheet${sheets > 1 ? 's' : ''}`;
  return (
    <Sheet visible={visible} onClose={onClose} title="Print on A4">
      <ThemedText type="caption" themeColor="textSecondary">
        Your design is {Math.round(doc.w)} × {Math.round(doc.h)} mm. The printer prints black on white: dark colours print solid, pale colours may not show.
      </ThemedText>
      <Segmented<SheetMode>
        value={choice.mode}
        options={[
          { key: 'center', label: 'One, real size' },
          { key: 'repeat', label: small ? 'Fill the sheet' : 'Repeat' },
          { key: 'fit', label: 'Biggest' },
        ]}
        onChange={(mode) => onChange({ ...choice, mode })}
      />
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
        <Toggle label="Cut marks" value={choice.cutMarks} onChange={(cutMarks) => onChange({ ...choice, cutMarks })} />
        <Toggle label="Edge to edge (4 mm margin)" value={choice.edge} onChange={(edge) => onChange({ ...choice, edge })} />
      </View>
      <ThemedText type="smallBold">{summary}</ThemedText>
      <PrimaryButton label="Preview & print" icon="print" onPress={onPrint} />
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
    toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
    toggleText: { fontFamily: BrandFonts.medium, fontSize: 14, color: Colors.light.text },
  })
);
