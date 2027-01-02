import type { HandEdit } from './edit';

/**
 * composePage() of clean-page.ts as a Skia shader, so the strength slider and the ink switches follow the finger on
 * the phone. Nine samples a screen dot keep thin lines whole when the page is shown smaller than it is.
 * scripts/handwriting/check.ts compares it with composePage().
 */
export const RUB_SKSL = `
uniform shader page;
uniform shader map;
uniform float gap;
uniform float strength;
uniform float4 on;

half3 dot1(float2 p) {
  float2 c = floor(p) + 0.5;
  half3 seen = page.eval(c).rgb;
  half4 m = map.eval(c);
  float need = floor(float(m.r) * 255.0 + 0.5);
  if (need < 0.5 || need > strength + 0.5) return seen;
  float kind = floor(float(m.g) * 5.1 + 0.5);
  float use = kind < 1.5 ? on.x : kind < 2.5 ? on.y : kind < 3.5 ? on.z : on.w;
  return use > 0.5 ? half3(m.b) : seen;
}

half4 main(float2 p) {
  half3 sum = half3(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) sum += dot1(p + float2(float(x), float(y)) * gap);
  }
  return half4(sum / 9.0, 1.0);
}`;

/** `dot`: page dots under one screen dot; 0 when the page is drawn at its own size. */
export const rubUniforms = (edit: Pick<HandEdit, 'strength' | 'off'>, dot: number) => [dot / 3, edit.strength, ...[1, 2, 3, 4].map((kind) => (edit.off.includes(kind) ? 0 : 1))];
