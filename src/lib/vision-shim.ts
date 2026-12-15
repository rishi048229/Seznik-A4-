/**
 * On-device vision helpers (background removal) from the thermal-printer module.
 * They ship in a newer native build, so look them up at runtime and treat them as optional.
 */
export type VisionImage = { uri: string; width: number; height: number };

export type VisionApi = {
  isAvailable(): boolean;
  removeBackground(uri: string, opts?: { background?: string }): Promise<VisionImage>;
};

export function getVision(): VisionApi | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('thermal-printer') as { vision?: VisionApi };
    return mod.vision ?? null;
  } catch {
    return null;
  }
}

/** True when this build can remove photo backgrounds. */
export function canRemoveBackground() {
  try {
    return getVision()?.isAvailable() ?? false;
  } catch {
    return false;
  }
}
