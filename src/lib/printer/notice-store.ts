import AsyncStorage from '@/lib/sync/synced-storage';

import {
  afterNotice,
  parseNoticePrefs,
  resetNotices,
  THERMAL_NOTICE_KEY,
  type NoticePrefs,
  type OfficialKind,
} from '@/lib/printer/thermal-notice';

/** The phone's copy of the thermal-paper notice choices (synced like the other print settings). */

export async function loadNoticePrefs(): Promise<NoticePrefs> {
  try {
    return parseNoticePrefs(await AsyncStorage.getItem(THERMAL_NOTICE_KEY));
  } catch {
    return parseNoticePrefs(null);
  }
}

async function save(prefs: NoticePrefs) {
  try {
    await AsyncStorage.setItem(THERMAL_NOTICE_KEY, JSON.stringify(prefs));
  } catch {
    // Unsaved choices only mean the notice shows again next time.
  }
}

export async function recordNoticeAnswer(kind: OfficialKind | 'official' | null, dontShowAgain: boolean) {
  await save(afterNotice(await loadNoticePrefs(), kind, dontShowAgain));
}

/** Settings: show every thermal-paper notice again. */
export async function turnNoticesBackOn() {
  await save(resetNotices(await loadNoticePrefs()));
}
