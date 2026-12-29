import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Swatches } from '@/components/canvas/ui';
import { FormField } from '@/components/form';
import { PrimaryButton } from '@/components/primary-button';
import { ToggleRow } from '@/components/print-controls';
import { SignaturePad } from '@/components/signature-pad';
import { ThemedText } from '@/components/themed-text';
import { Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import type { FormFieldInfo, FormValue } from '@/lib/convert/pdf-edit';

const INKS = ['#111111', '#1a56db', '#d32f2f'];

function Sheet({ visible, title, onClose, children }: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      {/* A modal is a window of its own: gestures need their own root in it. */}
      <GestureHandlerRootView style={styles.fill}>
        <KeyboardAvoidingView behavior="padding" style={styles.fill}>
          <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.scrim} />
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.three) }]}>
            <ThemedText type="subheading">{title}</ThemedText>
            {children}
          </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

export function SignSheet({ visible, strokes, color, onStrokes, onColor, onUse, onClose }: { visible: boolean; strokes: string[]; color: string; onStrokes: (s: string[]) => void; onColor: (c: string) => void; onUse: () => void; onClose: () => void }) {
  return (
    <Sheet visible={visible} title="Your signature" onClose={onClose}>
      <SignaturePad strokes={strokes} onChange={onStrokes} />
      <Swatches value={color} colors={INKS} onPick={onColor} />
      <ThemedText type="caption" themeColor="textSecondary">
        Saved for next time: Sign then puts it on the page straight away.
      </ThemedText>
      <View style={styles.row}>
        <PrimaryButton label="Clear" icon="trash" variant="ghost" compact disabled={!strokes.length} onPress={() => onStrokes([])} style={styles.grow} />
        <PrimaryButton label="Put on page" icon="checkmark" compact disabled={!strokes.length} onPress={onUse} style={styles.grow} />
      </View>
    </Sheet>
  );
}

export function FormSheet({ visible, fields, values, onValue, onClose }: { visible: boolean; fields: FormFieldInfo[]; values: Record<string, FormValue>; onValue: (name: string, value: FormValue) => void; onClose: () => void }) {
  // Choices open here: a pop-up would sit behind this sheet, which is a window of its own.
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Sheet visible={visible} title="Fill the form" onClose={onClose}>
      <ScrollView style={styles.form} contentContainerStyle={styles.formBody} keyboardShouldPersistTaps="handled">
        {fields.map((f) => {
          if (f.readOnly) return null;
          const value = values[f.name] ?? f.value;
          if (f.kind === 'text') return <FormField key={f.name} label={f.name} value={String(value ?? '')} onChangeText={(t) => onValue(f.name, t)} kind={f.multiline ? 'multiline' : 'text'} />;
          if (f.kind === 'checkbox') return <ToggleRow key={f.name} title={f.name} value={value === true} onChange={(v) => onValue(f.name, v)} />;
          return (
            <View key={f.name} style={styles.choices}>
              <View style={styles.row}>
                <ThemedText type="small" style={styles.grow} numberOfLines={2}>
                  {f.name}
                </ThemedText>
                <PrimaryButton
                  label={Array.isArray(value) ? value.join(', ') || 'Choose' : String(value || 'Choose')}
                  variant="secondary"
                  compact
                  disabled={!f.options?.length}
                  onPress={() => setOpen(open === f.name ? null : f.name)}
                />
              </View>
              {open === f.name
                ? (f.options ?? []).map((option) => (
                    <PrimaryButton
                      key={option}
                      label={option}
                      compact
                      variant={(Array.isArray(value) ? value.includes(option) : value === option) ? 'primary' : 'secondary'}
                      onPress={() => {
                        onValue(f.name, f.kind === 'list' ? [option] : option);
                        setOpen(null);
                      }}
                    />
                  ))
                : null}
            </View>
          );
        })}
      </ScrollView>
      <PrimaryButton label="Done" icon="checkmark" onPress={onClose} />
    </Sheet>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    fill: { flex: 1 },
    scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: { backgroundColor: Colors.light.surface, borderTopLeftRadius: Radius.lg, borderTopRightRadius: Radius.lg, padding: Spacing.three, gap: Spacing.three, maxHeight: '85%' },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    grow: { flex: 1 },
    choices: { gap: Spacing.two },
    form: { flexGrow: 0 },
    formBody: { gap: Spacing.three },
  }),
);
