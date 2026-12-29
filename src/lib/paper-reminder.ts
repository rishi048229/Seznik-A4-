import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { dueIn, NO_REMINDER, readReminder, REMINDER_PRODUCT, type PaperReminder, type ReminderPaper } from '@/lib/paper-reminder-core';

const KEY = 'a4.shop.reminder';
const CHANNEL = 'paper';
/** Reminders are handed to the phone a few rounds ahead, so they keep coming when the app is not opened. */
const ROUNDS = 4;

const store = { value: NO_REMINDER, started: false, listeners: new Set<() => void>() };

function commit(next: PaperReminder) {
  store.value = next;
  store.listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  if (!store.started) {
    store.started = true;
    void AsyncStorage.getItem(KEY)
      .then((raw) => raw && commit(readReminder(JSON.parse(raw))))
      .catch(() => undefined);
  }
  store.listeners.add(listener);
  return () => {
    store.listeners.delete(listener);
  };
}

const read = () => store.value;
export const usePaperReminder = () => useSyncExternalStore(subscribe, read, read);

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function clearScheduled() {
  for (let i = 0; i < ROUNDS; i++) await Notifications.cancelScheduledNotificationAsync(`paper-${i}`).catch(() => undefined);
}

/** True when the phone will really show it. */
async function schedule(reminder: PaperReminder): Promise<boolean> {
  await clearScheduled();
  // Android 13 asks only once a channel exists.
  // eslint-disable-next-line import/namespace -- the enum is there; the rule does not see the re-export
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Paper reminders', importance: Notifications.AndroidImportance.DEFAULT });
  let { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (!granted && canAskAgain) ({ granted } = await Notifications.requestPermissionsAsync());
  if (!granted) return false;
  const what = reminder.paper === 'rolls' ? 'A4 rolls' : 'A4 sheets';
  let at = reminder.nextAt;
  for (let i = 0; i < ROUNDS; i++) {
    await Notifications.scheduleNotificationAsync({
      identifier: `paper-${i}`,
      content: { title: `Running low on ${what}?`, body: 'Check your paper and order more before you run out.', data: { url: `/store/${REMINDER_PRODUCT[reminder.paper]}` } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: CHANNEL },
    });
    at = dueIn(reminder.every, at);
  }
  return true;
}

/** Turns the reminder on, or starts the time again ("I have paper"). Resolves to whether notifications are allowed. */
export async function setPaperReminder(paper: ReminderPaper, every: number): Promise<boolean> {
  const next: PaperReminder = { on: true, paper, every, nextAt: dueIn(every, Date.now()) };
  commit(next);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  return schedule(next).catch(() => false);
}

export async function stopPaperReminder() {
  const next = { ...store.value, on: false, nextAt: 0 };
  commit(next);
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
  await clearScheduled();
}

/** The account's data is being removed from this phone. The old shop's cart held a delivery address. */
export async function forgetShop() {
  commit(NO_REMINDER);
  await AsyncStorage.removeItem(KEY).catch(() => undefined);
  await AsyncStorage.removeItem('a4.store.cart.v1').catch(() => undefined);
  await clearScheduled();
}
