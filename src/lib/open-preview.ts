import { type Href, router } from 'expo-router';

import { setPreview, type PreviewPayload } from '@/lib/preview-session';
import { addRecent } from '@/lib/storage/recents';

export function openPreview(payload: PreviewPayload, saveRecent = true) {
  setPreview(payload);
  if (saveRecent) {
    addRecent({
      id: `${payload.kind}-${payload.title}-${Date.now()}`,
      title: payload.title,
      kind: payload.kind,
      uri: payload.uri,
      html: payload.html,
      mimeType: payload.mimeType,
      at: Date.now(),
    }).catch(() => {
      // The recents list is a convenience: a full disk or broken storage must not stop the preview.
    });
  }
  router.push('/preview' as Href);
}
