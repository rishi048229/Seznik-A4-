import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/**
 * Display preferences from the Seznik Glass System:
 * - simple: "Simple view (high contrast)": solid surfaces, flat backdrop, no motion.
 *   On by choice, or automatically when the phone asks for reduced motion/transparency.
 * - reduceMotion: no idle loops, no draw-in, no drifting backdrop.
 * - realBlur: true glass is allowed on the dock and + menu (off on phones under 4 GB RAM).
 */
export type UiPrefs = {
  simple: boolean;
  simpleChosen: boolean;
  reduceMotion: boolean;
  realBlur: boolean;
};

const KEY = 'a4.ui.simple-view';
const LOW_MEMORY_BYTES = 4 * 1024 * 1024 * 1024 * 0.9;

let chosen = false;
let systemMotion = false;
let systemTransparency = false;
let started = false;
const listeners = new Set<(prefs: UiPrefs) => void>();

function current(): UiPrefs {
  const lowMemory = typeof Device.totalMemory === 'number' && Device.totalMemory < LOW_MEMORY_BYTES;
  const simple = chosen || systemTransparency;
  return {
    simple,
    simpleChosen: chosen,
    reduceMotion: simple || systemMotion,
    realBlur: !simple && !lowMemory,
  };
}

function emit() {
  const prefs = current();
  listeners.forEach((listener) => listener(prefs));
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

export function useUiPrefs(): UiPrefs {
  const [prefs, setPrefs] = useState(current);
  useEffect(() => {
    start();
    listeners.add(setPrefs);
    return () => {
      listeners.delete(setPrefs);
    };
  }, []);
  return prefs;
}
