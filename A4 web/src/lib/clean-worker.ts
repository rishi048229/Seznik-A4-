import { cleanPage } from '@/lib/handwriting/clean-page';

/** Finds handwriting off the main thread: a page takes about half a second. */
const scope = self as unknown as { onmessage: ((e: MessageEvent<{ id: number; data: Uint8ClampedArray; width: number; height: number }>) => void) | null; postMessage: (message: unknown, transfer: Transferable[]) => void };

scope.onmessage = ({ data: { id, data, width, height } }) => {
  try {
    const clean = cleanPage(data, width, height);
    scope.postMessage({ id, clean }, [clean.page.buffer, clean.map.buffer]);
  } catch {
    scope.postMessage({ id, clean: null }, []);
  }
};
