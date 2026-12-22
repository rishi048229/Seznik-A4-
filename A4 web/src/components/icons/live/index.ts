/**
 * Live icons: the studio's own icon set (rounded 1.8 stroke, Seznik green accent) with a slow, self-running
 * idle animation per icon. Use `liveIconFor({ key, to, label })` for tools (falls back to a generic live
 * icon), or import an icon by name. See LiveSvg.tsx for the motion rules and live.css for the loops.
 */
export { LiveSvg, type LiveIcon, type LiveIconProps } from './LiveSvg';
export * from './icons';
export { LIVE_ICONS, liveIconFor, type LiveIconName } from './resolve';
