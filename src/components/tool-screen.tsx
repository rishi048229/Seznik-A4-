import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { A4Sheet } from '@/components/a4-sheet';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { FormActionBar, FormField, FormSection } from '@/components/form';
import { Segmented, SettingGroup, Stepper, ToggleRow, controlStyles } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { T, type Values, sheetHtml, sheetPreview } from '@/lib/printables/sheet';
import { canShuffle, fieldNow, type Field, type ToolDef, defaultValues, toolDocTitle } from '@/lib/tools/registry';
import { loadToolValues, noteToolUsed, saveToolValues } from '@/lib/tools/store';

type Props = {
  tool: ToolDef;
  /** Small label over the title, e.g. "Kids corner". */
  eyebrow: string;
};

/** The pages of a tool, or a single page that says what went wrong, so a bad input never crashes the screen. */
function pagesOf(tool: ToolDef, values: Values): string[] {
  try {
    const pages = tool.generate?.(values) ?? [];
    if (pages.length > 0) return pages;
    return [T('Nothing to print yet', 105, 148, 6, { anchor: 'middle', weight: 600 })];
  } catch (error) {
    console.warn(`[tool:${tool.id}]`, error);
    return [T('Could not make this sheet', 105, 140, 6, { anchor: 'middle', weight: 700 }) + T('Change an option and try again.', 105, 150, 4, { anchor: 'middle' })];
  }
}

export function ToolScreen({ tool, eyebrow }: Props) {
  const [values, setValues] = useState<Values>(() => ({
    ...defaultValues(tool),
    ...(tool.random ? { seed: Math.floor(Math.random() * 900000) + 1 } : {}),
  }));
  const [page, setPage] = useState(0);
  const loaded = useRef(false);

  // Open as it was left: saved options replace the defaults (only for options the tool still has).
  useEffect(() => {
    let alive = true;
    void loadToolValues(tool.id).then((saved) => {
      if (!alive) return;
      if (saved) {
        setValues((current) => {
          const next: Values = { ...current };
          for (const field of tool.fields) {
            const value = saved[field.key];
            if (value !== undefined && typeof value === typeof field.default) next[field.key] = value;
          }
          return next;
        });
      }
      loaded.current = true;
    });
    return () => {
      alive = false;
    };
  }, [tool]);

  useEffect(() => {
    if (!loaded.current) return;
    const timer = setTimeout(() => void saveToolValues(tool.id, values), 500);
    return () => clearTimeout(timer);
  }, [tool.id, values]);

  const deferred = useDeferredValue(values);
  const pages = useMemo(() => pagesOf(tool, deferred), [tool, deferred]);
  const shown = Math.min(page, pages.length - 1);
  const xml = useMemo(() => sheetPreview(pages[shown]), [pages, shown]);

  function set(key: string, value: string | number | boolean) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function print() {
    void noteToolUsed(tool.group, tool.id);
    openPreview({
      title: toolDocTitle(tool, values),
      kind: 'template',
      html: sheetHtml(pages),
      preset: { content: 'text' },
      pageCount: pages.length,
    });
  }

  const visible = tool.fields.filter((field) => !field.when || field.when(values));
  // Typed-in text (names, titles, word lists) first, then the layout choices.
  const words = visible.filter((field) => field.type === 'text');
  const options = visible.filter((field) => field.type !== 'text');

  return (
    <Screen
      title={tool.title}
      eyebrow={eyebrow}
      subtitle={tool.hint}
      tabBar={false}
      backdrop="quiet"
      footer={
        <FormActionBar
          summary={{ label: 'A4, true to size', value: `${pages.length} page${pages.length === 1 ? '' : 's'}` }}
          primary={{ label: 'Preview & print', icon: 'print', onPress: print }}
        />
      }>
      <View style={styles.previewWrap}>
        <A4Sheet>
          <Animated.View key={`${tool.id}-${shown}`} entering={FadeIn.duration(Motion.enterMs)} style={StyleSheet.absoluteFill}>
            <SvgXml xml={xml} width="100%" height="100%" />
          </Animated.View>
        </A4Sheet>
        <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
          {pages.length > 1 ? `Page ${shown + 1} of ${pages.length}` : '1 page'} · A4, true to size
        </ThemedText>
        {pages.length > 1 ? (
          <View style={styles.center}>
            <Stepper label="Page" value={shown + 1} max={pages.length} onChange={(value) => setPage(value - 1)} />
          </View>
        ) : null}
      </View>

      {canShuffle(tool, values) ? (
        <AnimatedPressable
          accessibilityLabel="Make new problems"
          onPress={() => set('seed', Math.floor(Math.random() * 900000) + 1)}
          style={styles.shuffle}>
          <AppIcon name="shuffle" size={22} color={Colors.light.text} />
          <View style={styles.flex}>
            <ThemedText type="smallBold">New problems</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Shuffle for a different sheet, then print.
            </ThemedText>
          </View>
        </AnimatedPressable>
      ) : null}

      {words.length > 0 ? (
        <FormSection id="words" title="Your words" hint="What prints on the sheet." icon="create-outline">
          {words.map((field) => (
            <FieldControl key={field.key} field={fieldNow(field, values)} value={values[field.key]} onChange={(value) => set(field.key, value)} />
          ))}
        </FormSection>
      ) : null}
      {options.length > 0 ? (
        <FormSection id="options" title="Options" hint="Change any of these; the preview follows." icon="options-outline">
          {options.map((field) => (
            <FieldControl key={field.key} field={fieldNow(field, values)} value={values[field.key]} onChange={(value) => set(field.key, value)} />
          ))}
        </FormSection>
      ) : null}
    </Screen>
  );
}

function FieldControl({ field, value, onChange }: { field: Field; value: string | number | boolean; onChange: (value: string | number | boolean) => void }) {
  switch (field.type) {
    case 'toggle':
      return <ToggleRow title={field.label} hint={field.hint} value={Boolean(value)} onChange={onChange} />;
    case 'choice': {
      const options = field.options.map((option) => ({ value: option.value, label: option.label, hint: option.hint }));
      return (
        <SettingGroup title={field.label} note={field.note}>
          <Segmented options={options} value={String(value)} onChange={onChange} columns={field.columns && field.columns > 1 ? field.columns : undefined} />
        </SettingGroup>
      );
    }
    case 'number':
      return (
        <SettingGroup title={field.label} note={field.note}>
          {field.max - field.min > 60 ? (
            <NumberBox value={Number(value)} min={field.min} max={field.max} label={field.label} onChange={onChange} />
          ) : (
            <Stepper label={field.label} value={Math.min(field.max, Number(value))} min={field.min} max={field.max} step={field.step ?? 1} onChange={onChange} />
          )}
        </SettingGroup>
      );
    default:
      return (
        <FormField
          label={field.label}
          value={String(value ?? '')}
          onChangeText={onChange}
          placeholder={field.placeholder}
          hint={field.note}
          kind={field.multiline ? 'multiline' : 'text'}
          autoCapitalize={field.multiline ? 'sentences' : 'words'}
        />
      );
  }
}

/** A number typed straight in, for wide ranges where tapping + would take forever. */
function NumberBox({ value, min, max, label, onChange }: { value: number; min: number; max: number; label: string; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setDraft(String(value));
  }
  return (
    <TextInput
      value={draft}
      onChangeText={(text) => {
        setDraft(text);
        const parsed = Number(text);
        if (text.trim() !== '' && text !== '-' && Number.isFinite(parsed)) onChange(Math.min(max, Math.max(min, Math.round(parsed))));
      }}
      onBlur={() => setDraft(String(value))}
      keyboardType="numbers-and-punctuation"
      accessibilityLabel={`${label}, from ${min} to ${max}`}
      style={controlStyles.input}
    />
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  previewWrap: {
    gap: Spacing.two,
  },
  center: {
    alignSelf: 'center',
    textAlign: 'center',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  multiline: {
    minHeight: 120,
    paddingTop: 14,
    paddingBottom: 14,
  },
  shuffle: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 20,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
  },
})
);
