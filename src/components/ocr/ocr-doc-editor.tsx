import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { OcrTableGrid } from '@/components/ocr/ocr-table-grid';
import { ThemedText } from '@/components/themed-text';
import { BrandFonts, Colors, Spacing, themedStyles } from '@/constants/theme';
import {
  convertBlock,
  insertBlock,
  moveBlock,
  newBlock,
  removeBlock,
  updateBlock,
  type DocBlock,
  type DocBlockKind,
  type OcrDoc,
} from '@/lib/ocr';

const KINDS: { kind: DocBlockKind; label: string; icon: AppIconName }[] = [
  { kind: 'paragraph', label: 'Text', icon: 'text' },
  { kind: 'heading', label: 'Heading', icon: 'heading' },
  { kind: 'list', label: 'List', icon: 'list' },
  { kind: 'table', label: 'Table', icon: 'grid' },
  { kind: 'field', label: 'Field', icon: 'pricetag' },
];

const LEVELS: Record<1 | 2 | 3, string> = { 1: 'Large', 2: 'Medium', 3: 'Small' };

/** Below this OCR was unsure: the block shows "Check this". */
export const LOW_CONFIDENCE = 0.62;

const isHindi = (block: DocBlock) => block.lang === 'hi' || block.lang === 'mixed';

/** The editable document: a card per block (text field, list, table grid or label/value). */
export function OcrDocEditor({ doc, onChange }: { doc: OcrDoc; onChange: (doc: OcrDoc) => void }) {
  return (
    <View style={styles.list}>
      {doc.blocks.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No text in the document. Add a block below.
        </ThemedText>
      ) : null}
      {doc.blocks.map((block, index) => (
        <BlockCard
          key={block.id}
          block={block}
          first={index === 0}
          last={index === doc.blocks.length - 1}
          onPatch={(patch) => onChange(updateBlock(doc, block.id, patch))}
          onKind={(kind) => onChange({ ...doc, blocks: doc.blocks.map((item) => (item.id === block.id ? convertBlock(item, kind) : item)) })}
          onMove={(by) => onChange(moveBlock(doc, block.id, by))}
          onRemove={() => onChange(removeBlock(doc, block.id))}
        />
      ))}
      <ThemedText type="smallBold">Add</ThemedText>
      <View style={styles.chips}>
        {KINDS.map((item) => (
          <Chip key={item.kind} label={item.label} icon={item.icon} onPress={() => onChange(insertBlock(doc, newBlock(item.kind)))} />
        ))}
      </View>
    </View>
  );
}

function BlockCard({
  block,
  first,
  last,
  onPatch,
  onKind,
  onMove,
  onRemove,
}: {
  block: DocBlock;
  first: boolean;
  last: boolean;
  onPatch: (patch: Partial<DocBlock>) => void;
  onKind: (kind: DocBlockKind) => void;
  onMove: (by: number) => void;
  onRemove: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const kind = KINDS.find((item) => item.kind === block.kind) ?? KINDS[0];
  const low = block.confidence !== undefined && block.confidence < LOW_CONFIDENCE;
  const font = isHindi(block) ? styles.hindi : null;

  return (
    <View style={[styles.card, low && styles.cardLow]}>
      <View style={styles.bar}>
        <AnimatedPressable accessibilityLabel={`${kind.label}. Change what this part is`} onPress={() => setMenu((value) => !value)} hitSlop={{ top: 4, bottom: 4 }} style={styles.kind}>
          <AppIcon name={kind.icon} size={16} color={Colors.light.primaryInk} />
          <ThemedText type="caption" style={styles.kindText}>
            {kind.label}
          </ThemedText>
          <AppIcon name={menu ? 'chevron-up' : 'chevron-down'} size={14} color={Colors.light.textSecondary} />
        </AnimatedPressable>
        {block.kind === 'heading' ? (
          <AnimatedPressable
            accessibilityLabel={`Heading size ${LEVELS[block.level]}. Change`}
            onPress={() => onPatch({ level: (block.level % 3) + 1 } as Partial<DocBlock>)}
            hitSlop={{ top: 4, bottom: 4 }} style={styles.kind}>
            <ThemedText type="caption" style={styles.kindText}>
              {LEVELS[block.level]}
            </ThemedText>
          </AnimatedPressable>
        ) : null}
        {block.kind === 'list' ? (
          <AnimatedPressable accessibilityLabel={block.ordered ? 'Numbered list. Switch to bullets' : 'Bulleted list. Switch to numbers'} onPress={() => onPatch({ ordered: !block.ordered } as Partial<DocBlock>)} hitSlop={{ top: 4, bottom: 4 }} style={styles.kind}>
            <ThemedText type="caption" style={styles.kindText}>
              {block.ordered ? '1. Numbers' : '• Bullets'}
            </ThemedText>
          </AnimatedPressable>
        ) : null}
        {low ? (
          <ThemedText type="caption" style={styles.low}>
            Check this
          </ThemedText>
        ) : null}
        <View style={styles.flex} />
        <IconButton icon="arrow-up" label="Move up" disabled={first} onPress={() => onMove(-1)} />
        <IconButton icon="arrow-down" label="Move down" disabled={last} onPress={() => onMove(1)} />
        <IconButton icon="trash" label="Delete this part" onPress={onRemove} />
      </View>

      {menu ? (
        <View style={styles.chips}>
          {KINDS.map((item) => (
            <Chip
              key={item.kind}
              label={item.label}
              icon={item.icon}
              selected={item.kind === block.kind}
              onPress={() => {
                setMenu(false);
                onKind(item.kind);
              }}
            />
          ))}
        </View>
      ) : null}

      {block.kind === 'table' ? (
        <OcrTableGrid rows={block.rows} header={block.header} onChange={(rows) => onPatch({ rows } as Partial<DocBlock>)} onHeader={(header) => onPatch({ header } as Partial<DocBlock>)} />
      ) : block.kind === 'field' ? (
        <View style={styles.field}>
          <TextInput
            value={block.label}
            onChangeText={(label) => onPatch({ label } as Partial<DocBlock>)}
            placeholder="Label"
            placeholderTextColor={Colors.light.muted}
            accessibilityLabel="Label"
            style={[styles.input, styles.label, font]}
          />
          <TextInput
            value={block.value}
            onChangeText={(value) => onPatch({ value } as Partial<DocBlock>)}
            placeholder="Value"
            placeholderTextColor={Colors.light.muted}
            accessibilityLabel={`${block.label || 'Field'} value`}
            multiline
            style={[styles.input, styles.flex, font]}
          />
        </View>
      ) : block.kind === 'list' ? (
        <TextInput
          value={block.items.join('\n')}
          onChangeText={(text) => onPatch({ items: text.split('\n') } as Partial<DocBlock>)}
          multiline
          placeholder="One item per line"
          placeholderTextColor={Colors.light.muted}
          accessibilityLabel="List items, one per line"
          style={[styles.input, font]}
          textAlignVertical="top"
        />
      ) : (
        <TextInput
          value={block.text}
          onChangeText={(text) => onPatch({ text } as Partial<DocBlock>)}
          multiline
          placeholder={block.kind === 'heading' ? 'Heading' : 'Type text…'}
          placeholderTextColor={Colors.light.muted}
          accessibilityLabel={block.kind === 'heading' ? 'Heading' : 'Paragraph'}
          style={[styles.input, block.kind === 'heading' && (block.level === 1 ? styles.h1 : block.level === 2 ? styles.h2 : styles.h3), font]}
          textAlignVertical="top"
        />
      )}
    </View>
  );
}

function IconButton({ icon, label, onPress, disabled }: { icon: AppIconName; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <AnimatedPressable accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.iconButton, disabled && styles.dim]}>
      <AppIcon name={icon} size={18} color={Colors.light.textSecondary} />
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    list: {
      gap: Spacing.two,
    },
    flex: {
      flex: 1,
    },
    dim: {
      opacity: 0.35,
    },
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    card: {
      borderRadius: 18,
      backgroundColor: Colors.light.surface,
      borderWidth: 1,
      borderColor: Colors.light.border,
      padding: 12,
      gap: Spacing.two,
    },
    cardLow: {
      borderColor: '#E0A100',
    },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    kind: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      minHeight: 36,
      paddingHorizontal: 10,
      borderRadius: 12,
      backgroundColor: Colors.light.backgroundElement,
    },
    kindText: {
      fontFamily: BrandFonts.semibold,
      color: Colors.light.text,
    },
    low: {
      fontFamily: BrandFonts.semibold,
      color: '#8A5A00',
      backgroundColor: '#FFF1C7',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      overflow: 'hidden',
    },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    field: {
      flexDirection: 'row',
      gap: 8,
    },
    input: {
      minHeight: 44,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: Colors.light.background,
      color: Colors.light.text,
      fontFamily: BrandFonts.medium,
      fontSize: 15,
      lineHeight: 22,
    },
    label: {
      width: '36%',
      fontFamily: BrandFonts.semibold,
    },
    hindi: {
      // Switzer has no Devanagari: let the system font draw Hindi.
      fontFamily: undefined,
      lineHeight: 26,
    },
    h1: {
      fontFamily: BrandFonts.bold,
      fontSize: 22,
      lineHeight: 28,
    },
    h2: {
      fontFamily: BrandFonts.bold,
      fontSize: 18,
      lineHeight: 24,
    },
    h3: {
      fontFamily: BrandFonts.semibold,
      fontSize: 16,
      lineHeight: 22,
    },
  })
);
