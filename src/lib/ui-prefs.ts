import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Display preferences from the Seznik Glass System:
 * - simple: "Simple view (high contrast)": solid surfaces, flat backdrop, no motion.
 *   On by choice, or automatically when the phone asks for reduced motion/transparency.
 * - reduceMotion: no idle loops, no draw-in, no drifting backdrop.
 * - realBlur: true glass is allowed on the dock and + menu. Not on Android: there the page is drawn once more for
 *   every glass part in every frame, which tripled the work of scrolling Home.
 */
export type UiPrefs = {
  simple: boolean;
  simpleChosen: boolean;
  reduceMotion: boolean;
  realBlur: boolean;
  /** Feature icons act out their story. Off with less motion, unless the person switched them on here. */
  iconsMove: boolean;
  /** The phone's own "remove animations" setting is on. */
  systemStill: boolean;
};

const KEY = 'a4.ui.simple-view';
const ICONS_KEY = 'a4.ui.moving-icons';
/** Live blur redraws with everything that moves under it; phones sold with less than 6 GB get the frosted fill. */
const LOW_MEMORY_BYTES = 6 * 1024 * 1024 * 1024 * 0.9;

let chosen = false;
let iconsChosen: boolean | null = null;
let systemMotion = false;
let systemTransparency = false;
let started = false;
const listeners = new Set<() => void>();

function current(): UiPrefs {
  const lowMemory = typeof Device.totalMemory === 'number' && Device.totalMemory < LOW_MEMORY_BYTES;
  const simple = chosen || systemTransparency;
  return {
    simple,
    simpleChosen: chosen,
    reduceMotion: simple || systemMotion,
    realBlur: Platform.OS === 'ios' && !simple && !lowMemory,
    iconsMove: iconsChosen ?? !(simple || systemMotion),
    systemStill: systemMotion,
  };
}

let prefs = current();

/** Every icon listens here, so they only hear about real changes. */
function emit() {
  const next = current();
  if ((Object.keys(next) as (keyof UiPrefs)[]).every((key) => next[key] === prefs[key])) return;
  prefs = next;
  listeners.forEach((listener) => listener());
}

function start() {
  if (started) return;
  started = true;
  void AsyncStorage.getItem(KEY)
    .then((value) => {
      chosen = value === '1';
      emit();
    })
    .catch(() => undefined);
  void AsyncStorage.getItem(ICONS_KEY)
    .then((value) => {
      iconsChosen = value === null ? null : value === '1';
      emit();
    })
    .catch(() => undefined);
  void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
    systemMotion = value;
    emit();
  });
  AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
    systemMotion = value;
    emit();
  });
  if (Platform.OS === 'ios') {
    void AccessibilityInfo.isReduceTransparencyEnabled().then((value) => {
      systemTransparency = value;
      emit();
    });
    AccessibilityInfo.addEventListener('reduceTransparencyChanged', (value) => {
      systemTransparency = value;
      emit();
    });
  }
}

export function setSimpleView(value: boolean) {
  chosen = value;
  emit();
  void AsyncStorage.setItem(KEY, value ? '1' : '0');
}

export function setMovingIcons(value: boolean) {
  iconsChosen = value;
  emit();
  void AsyncStorage.setItem(ICONS_KEY, value ? '1' : '0');
}

const snapshot = () => prefs;
function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUiPrefs(): UiPrefs {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
