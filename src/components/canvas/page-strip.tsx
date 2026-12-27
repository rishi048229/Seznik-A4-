import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BrandFonts, Colors, Radius, Spacing, themedStyles } from '@/constants/theme';
import type { Doc } from '@/lib/canvas/types';

import { PageThumb } from './thumb';
import { Text } from './ui';

type Props = {
  doc: Doc;
  index: number;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (delta: -1 | 1) => void;
};

const THUMB_H = 44;

/** The pages of the design: thumbnails to jump between, and add / copy / move / delete. */
export function PageStrip({ doc, index, onSelect, onAdd, onDuplicate, onDelete, onMove }: Props) {
  const thumbW = Math.max(24, Math.min(58, THUMB_H * (doc.w / doc.h)));
  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {doc.pages.map((page, i) => (
          <Pressable key={page.id} accessibilityRole="button" accessibilityLabel={`Page ${i + 1}`} accessibilityState={{ selected: i === index }} onPress={() => onSelect(i)} style={[styles.item, i === index && styles.itemOn]}>
            <PageThumb page={page} w={doc.w} h={doc.h} width={thumbW} />
            <Text style={styles.num}>{i + 1}</Text>
          </Pressable>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Add a page" onPress={onAdd} style={styles.add}>
          <Ionicons name="add" size={22} color={Colors.light.text} />
        </Pressable>
      </ScrollView>
      <View style={styles.actions}>
        <Pressable accessibilityLabel="Move page earlier" disabled={index === 0} onPress={() => onMove(-1)} style={[styles.act, index === 0 && styles.dim]}>
          <Ionicons name="chevron-back" size={18} color={Colors.light.text} />
        </Pressable>
        <Pressable accessibilityLabel="Move page later" disabled={index === doc.pages.length - 1} onPress={() => onMove(1)} style={[styles.act, index === doc.pages.length - 1 && styles.dim]}>
          <Ionicons name="chevron-forward" size={18} color={Colors.light.text} />
        </Pressable>
        <Pressable accessibilityLabel="Duplicate this page" onPress={onDuplicate} style={styles.act}>
          <Ionicons name="copy-outline" size={18} color={Colors.light.text} />
        </Pressable>
        <Pressable accessibilityLabel="Delete this page" disabled={doc.pages.length <= 1} onPress={onDelete} style={[styles.act, doc.pages.length <= 1 && styles.dim]}>
          <Ionicons name="trash-outline" size={18} color={Colors.light.danger} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    wrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.light.surface, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.border, paddingLeft: Spacing.two },
    row: { gap: 8, alignItems: 'center', paddingVertical: 6, paddingRight: 8 },
    item: { alignItems: 'center', gap: 2, padding: 3, borderRadius: Radius.sm, borderWidth: 2, borderColor: 'transparent' },
    itemOn: { borderColor: Colors.light.primary },
    num: { fontFamily: BrandFonts.medium, fontSize: 10, color: Colors.light.textSecondary },
    add: { width: 44, height: 44, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.light.surfaceRaised },
    actions: { flexDirection: 'row' },
    act: { width: 40, height: 48, alignItems: 'center', justifyContent: 'center' },
    dim: { opacity: 0.3 },
  })
);
