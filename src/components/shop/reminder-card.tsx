import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AnimatedPressable } from '@/components/animated-pressable';
import { buyOnAmazon } from '@/components/shop/shop-ui';
import { StoryIcon } from '@/components/story-icon';
import { findProduct } from '@/constants/store';
import { BrandFonts, Colors, themedStyles } from '@/constants/theme';
import { Alert, toast } from '@/lib/dialog';
import { setPaperReminder, stopPaperReminder, usePaperReminder } from '@/lib/paper-reminder';
import { isDue, REMINDER_EVERY, REMINDER_PRODUCT, reminderLine, type ReminderPaper } from '@/lib/paper-reminder-core';

const PAPERS: { key: ReminderPaper; label: string }[] = [
  { key: 'rolls', label: 'A4 rolls' },
  { key: 'sheets', label: 'A4 sheets' },
];

/** "Never run out of paper": which paper, how often, and what to do when the time has come. */
export function ReminderCard({ start }: { start?: ReminderPaper }) {
  const reminder = usePaperReminder();
  const [now] = useState(() => Date.now());
  const paper = reminder.on ? reminder.paper : (start ?? reminder.paper);
  const [chosen, setChosen] = useState<ReminderPaper | null>(null);
  const shown = chosen ?? paper;
  const due = isDue(reminder, now);

  const save = async (nextPaper: ReminderPaper, every: number) => {
    const allowed = await setPaperReminder(nextPaper, every);
    if (allowed) toast({ message: 'Reminder set. Your phone will tell you.', tone: 'success' });
    else Alert.alert('Notifications are off', 'The reminder is saved and shows inside the app. To get it as a notification too, allow notifications for this app in your phone’s settings.');
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <StoryIcon name="alarm" size={42} />
        <View style={styles.flex}>
          <Text maxFontSizeMultiplier={1.3} style={styles.title}>
            Never run out of paper
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={styles.line} accessibilityLiveRegion="polite">
            {reminderLine(reminder, now)}
          </Text>
        </View>
      </View>

      {due ? (
        <View style={styles.row}>
          <Pick label="Order on Amazon" on onPress={() => void buyOnAmazon(findProduct(REMINDER_PRODUCT[reminder.paper])!.options[0])} />
          <Pick label="I have paper" onPress={() => void save(reminder.paper, reminder.every)} />
        </View>
      ) : null}

      <View style={styles.row}>
        {PAPERS.map((item) => (
          <Pick
            key={item.key}
            label={item.label}
            on={shown === item.key}
            onPress={() => {
              setChosen(item.key);
              if (reminder.on && reminder.paper !== item.key) void save(item.key, reminder.every);
            }}
          />
        ))}
      </View>
      <View style={styles.row}>
        {REMINDER_EVERY.map((item) => (
          <Pick key={item.days} label={item.label} on={reminder.on && reminder.every === item.days} onPress={() => void save(shown, item.days)} />
        ))}
      </View>
      {reminder.on ? (
        <AnimatedPressable accessibilityLabel="Turn the paper reminder off" hitSlop={8} onPress={() => void stopPaperReminder()} style={styles.off}>
          <Text style={styles.offText}>Turn off</Text>
        </AnimatedPressable>
      ) : null}
    </View>
  );
}

function Pick({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <AnimatedPressable accessibilityLabel={label} accessibilityState={{ selected: Boolean(on) }} onPress={onPress} style={[styles.pick, on && styles.pickOn]}>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={[styles.pickText, on && styles.pickTextOn]}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { padding: 16, gap: 10, borderRadius: 24, backgroundColor: Colors.light.surface, borderWidth: 1, borderColor: Colors.light.border },
    head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 2 },
    title: { fontFamily: BrandFonts.bold, fontSize: 17, lineHeight: 22, color: Colors.light.text },
    line: { fontFamily: BrandFonts.medium, fontSize: 13, lineHeight: 18, color: Colors.light.textSecondary },
    row: { flexDirection: 'row', gap: 8 },
    pick: { flex: 1, height: 44, paddingHorizontal: 4, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.light.borderStrong },
    pickOn: { backgroundColor: Colors.light.primarySolid, borderColor: Colors.light.primarySolid },
    pickText: { fontFamily: BrandFonts.semibold, fontSize: 13.5, lineHeight: 18, color: Colors.light.text },
    pickTextOn: { color: Colors.light.onPrimary },
    off: { alignSelf: 'center', paddingVertical: 4, paddingHorizontal: 12 },
    offText: { fontFamily: BrandFonts.semibold, fontSize: 13.5, lineHeight: 18, color: Colors.light.textSecondary },
  })
);
