import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Badge } from '@/components/bill-fields';
import { ThemedText } from '@/components/themed-text';
import { A4_RATIO, BrandFonts, Colors, Glass, InkOnLight, Spacing, themedStyles } from '@/constants/theme';
import { attempt } from '@/lib/assistant/attempt';
import { openCard, printCard, shareCard } from '@/lib/assistant/bill-actions';
import type { Card } from '@/lib/assistant/types';
import { billTitle } from '@/lib/bills/bill-html';
import { formatDate, money, rupees } from '@/lib/bills/gst';
import { showError, toast } from '@/lib/dialog';

type Busy = 'print' | 'open' | 'share' | null;

/** A bill the assistant made or opened: a small A4 preview, the key facts, and Print / Open / Share PDF. */
export function AssistantBillCard({ card }: { card: Card }) {
  const [busy, setBusy] = useState<Busy>(null);
  const bill = card.document.bill;
  const total = card.totals?.total ?? 0;
  const paid = bill.status === 'paid';
  const estimate = bill.type === 'estimate';

  async function run(kind: Exclude<Busy, null>) {
    if (busy) return;
    setBusy(kind);
    const result = await attempt(() => (kind === 'print' ? printCard(card).then(() => true) : kind === 'share' ? shareCard(card).then(() => true) : openCard(card)));
    setBusy(null);
    if (!result.ok) {
      showError(kind === 'print' ? 'Could not print this bill' : kind === 'share' ? 'Could not share the PDF' : 'Could not open this bill', result.error, 'Try again.');
    } else if (!result.value) {
      toast({ message: "This bill hasn't reached this phone yet. Check that Cloud sync is on, then try again.", tone: 'warning' });
    }
  }

  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <MiniSheet card={card} />
        <View style={styles.facts}>
          <ThemedText type="label" themeColor="primaryDark">
            {billTitle(bill)}
          </ThemedText>
          <ThemedText type="smallBold" numberOfLines={1}>
            {bill.number}
          </ThemedText>
          <ThemedText type="small" numberOfLines={1}>
            {bill.customer.name || 'Cash customer'}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {formatDate(bill.date)} · {bill.lines.length} {bill.lines.length === 1 ? 'item' : 'items'}
          </ThemedText>
          <ThemedText type="subheading">{rupees(total, 0)}</ThemedText>
          {estimate ? <Badge label="Estimate" tone="neutral" /> : paid ? <Badge label="Paid" tone="paid" /> : <Badge label="Not paid" tone="due" />}
        </View>
      </View>
      <View style={styles.actions}>
        <CardButton label="Print" icon="print" primary busy={busy === 'print'} disabled={!!busy} onPress={() => void run('print')} />
        <CardButton label="Open" icon="open-outline" busy={busy === 'open'} disabled={!!busy} onPress={() => void run('open')} />
        <CardButton label="Share PDF" icon="share-social" busy={busy === 'share'} disabled={!!busy} onPress={() => void run('share')} />
      </View>
    </View>
  );
}

function CardButton({ label, icon, primary, busy, disabled, onPress }: { label: string; icon: AppIconName; primary?: boolean; busy: boolean; disabled: boolean; onPress: () => void }) {
  const color = primary ? Colors.light.onPrimary : Colors.light.text;
  return (
    <AnimatedPressable accessibilityLabel={label} onPress={onPress} disabled={disabled} style={[styles.button, primary ? styles.buttonPrimary : styles.buttonQuiet, disabled && !busy && styles.dim]}>
      {busy ? <ActivityIndicator size="small" color={color} /> : <AppIcon name={icon} size={18} color={color} selected={primary} accent={primary ? Colors.light.onPrimary : Colors.light.primary} />}
      <Text maxFontSizeMultiplier={1.3} style={[styles.buttonLabel, { color }]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

/** A tiny A4 page drawn from the bill itself: seller, title, a few lines and the total. */
function MiniSheet({ card }: { card: Card }) {
  const bill = card.document.bill;
  const lines = bill.lines.slice(0, 5);
  return (
    <View style={styles.sheet} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text numberOfLines={1} style={[styles.tiny, styles.tinyBold]}>
        {card.profile?.name || 'Your business'}
      </Text>
      <Text numberOfLines={1} style={styles.tiny}>
        {billTitle(bill).toUpperCase()} · {bill.number}
      </Text>
      <View style={styles.rule} />
      <Text numberOfLines={1} style={styles.tiny}>
        To: {bill.customer.name || 'Cash customer'}
      </Text>
      <View style={styles.rows}>
        {lines.map((line, index) => (
          <View key={index} style={styles.row}>
            <Text numberOfLines={1} style={[styles.tiny, styles.flex]}>
              {line.name}
            </Text>
            <Text style={styles.tiny}>{money(card.totals?.lines?.[index]?.amount ?? line.qty * line.rate)}</Text>
          </View>
        ))}
        {bill.lines.length > lines.length ? <Text style={styles.tiny}>+{bill.lines.length - lines.length} more</Text> : null}
      </View>
      <View style={styles.rule} />
      <View style={styles.row}>
        <Text style={[styles.tiny, styles.tinyBold, styles.flex]}>Total</Text>
        <Text style={[styles.tiny, styles.tinyBold]}>{money(card.totals?.total ?? 0)}</Text>
      </View>
    </View>
  );
}

const SHEET_W = 92;

const styles = themedStyles(() =>
  StyleSheet.create({
    card: {
      backgroundColor: Colors.light.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: Glass.solidBorder,
      boxShadow: Glass.shadow,
      padding: 14,
      gap: 14,
    },
    top: { flexDirection: 'row', gap: 14 },
    facts: { flex: 1, gap: 2, alignItems: 'flex-start' },
    flex: { flex: 1 },
    sheet: {
      width: SHEET_W,
      height: SHEET_W / A4_RATIO,
      backgroundColor: Colors.light.paper,
      borderRadius: 3,
      borderWidth: 1,
      borderColor: Colors.light.border,
      padding: 6,
      gap: 2,
      boxShadow: '0 6px 14px rgba(0, 92, 42, 0.14)',
      overflow: 'hidden',
    },
    tiny: { fontSize: 5.5, lineHeight: 7, color: InkOnLight, fontFamily: BrandFonts.medium },
    tinyBold: { fontFamily: BrandFonts.bold },
    rule: { height: StyleSheet.hairlineWidth, backgroundColor: '#C9D2CD', marginVertical: 2 },
    rows: { gap: 1, flex: 1 },
    row: { flexDirection: 'row', gap: 3 },
    actions: { flexDirection: 'row', gap: Spacing.two },
    button: {
      flex: 1,
      minHeight: 46,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 8,
    },
    buttonPrimary: { backgroundColor: Colors.light.primaryInk },
    buttonQuiet: { backgroundColor: Colors.light.surfaceRaised, borderWidth: 1, borderColor: Colors.light.border },
    dim: { opacity: 0.5 },
    buttonLabel: { fontFamily: BrandFonts.semibold, fontSize: 14 },
  }),
);
