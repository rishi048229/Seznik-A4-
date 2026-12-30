/*
 * The Seznik icon drawings, shared by the phone app (components/live-icon.tsx) and the website
 * (A4 web/src/components/icons). One language: 24x24, 1.8 round lines, one green accent part.
 *
 * A glyph is one string of parts joined by "|". Each part is `flags:shapes`:
 *   flags   kind letter, then optional [states it shows in] {state:x y turn scale;…} (turn origin) ~run[states]
 *   kind    (none) line, a accent line, f accent fill, b line that gets a soft fill when active,
 *           i fill in the line colour, r red line, q red fill, t faint line
 *   {…}     where the part sits in a state; "*" means every state
 *   ~run    motion that repeats only while something is in progress: spin, pulse, feed
 *   shapes  joined by ";": SVG path data, `O cx cy r` (circle) or `R x y w h r` (rounded box)
 * A leading `=name` sets the state shown when none is given. `on` is what `active` / `selected` switches to.
 *
 * Every glyph is a plain string constant so bundlers can drop the ones a page does not use.
 */

const DOC = 'b:M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z';
const FOLD = 'M13.5 3.5V9H19';
const PAGE = 'b:R5 3.5 14 17 2';
const SLASH = 'M4 4l16 16';
const CAL = 'b:R4 5 16 15.5 2.5|M4 9.8h16M8.5 3.2v3.4M15.5 3.2v3.4';
const RING = 'O12 12 8.5';
const LENS = 'b:O10.5 10.5 6.3|M15.2 15.2l5.1 5.1';
const CORNERS = 'M4 8.5v-2A2.5 2.5 0 0 1 6.5 4h2M15.5 4h2A2.5 2.5 0 0 1 20 6.5v2M20 15.5v2a2.5 2.5 0 0 1-2.5 2.5h-2M8.5 20h-2A2.5 2.5 0 0 1 4 17.5v-2';
const HEART = 'M12 20s-7.8-4.5-7.8-10.3A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.8 2.5C19.8 15.5 12 20 12 20z';
const STAR = 'M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z';
const BUBBLE = 'M12 4.2c-4.7 0-8.5 3.3-8.5 7.4 0 1.9.8 3.6 2.1 4.9L4.6 20l4-1.5c1 .3 2.2.5 3.4.5 4.7 0 8.5-3.3 8.5-7.4S16.7 4.2 12 4.2z';
const CLOUD = 'b:M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.5 1.1 4 4 0 0 1-.4 7.9z';
const TRAY = 'M4 15.5V18a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18v-2.5';
const TAG = 'M3.5 11.8V5A1.5 1.5 0 0 1 5 3.5h6.8l8.6 8.6a1.6 1.6 0 0 1 0 2.2l-6.1 6.1a1.6 1.6 0 0 1-2.2 0z';
const SPARK_TR = 'M18.5 2.6c.3 2 1 2.7 3 3-2 .3-2.7 1-3 3-.3-2-1-2.7-3-3 2-.3 2.7-1 3-3z';
const BAG = 'b:M5.8 7.8h12.4l1 11a1.7 1.7 0 0 1-1.7 1.8h-11a1.7 1.7 0 0 1-1.7-1.8z|M9 10.5V7a3 3 0 0 1 6 0v3.5';
const SHIELD = 'b:M12 3.5l7 2.6v5.4c0 4.4-2.9 7.5-7 9-4.1-1.5-7-4.6-7-9V6.1z';
const MOUNTAINS = 'M3.8 16.6l4.3-4.4a1.5 1.5 0 0 1 2.1 0l6.3 6.6M13.7 15.6l1.4-1.4a1.5 1.5 0 0 1 2.1 0l3.1 3.1';

// ---- arrows, signs, controls ------------------------------------------------------------------
export const chevron = '=right|{down:0 0 90;left:0 0 180;up:0 0 -90}(12 12):M9.2 5.5 15.7 12l-6.5 6.5';
export const arrow = '=right|{down:0 0 90;left:0 0 180;up:0 0 -90;upright:0 0 -45;downright:0 0 45}(12 12):M4.5 12h15M13.3 5.8l6.2 6.2-6.2 6.2';
export const plus = '=plus|[plus x]{x:0 0 45 1.08}(12 12):M12 5v14|{minus:0 0 0;x:0 0 45 1.08}(12 12):M5 12h14';
export const menu = '=menu|{x:0 5 45 .9}(12 7):M4.5 7h15|a[menu]:M4.5 12h15|{x:0 -5 -45 .9}(12 17):M4.5 17h15';
export const check = 'M5 12.8l4.6 4.6L19.2 7.4';
export const checks = 'M2.8 12.8l4.2 4.2 8.5-9|a:M11.5 16l1.2 1.2 8.6-9';
export const circle = `=off|b:${RING}|f[dot]:O12 12 3.8|a[on]:M8 12.3l2.8 2.8 5.3-5.7`;
export const square = '=off|b:R4 4 16 16 4|a[on]:M8 12.3l2.8 2.8 5.3-5.7';
export const circleX = `b:${RING}|a:M9 9l6 6M15 9l-6 6`;
export const ban = `${RING}|a:M6 6l12 12`;
export const info = `b:${RING}|a:M12 11.3v5|f:O12 7.8 1.15`;
export const help = `b:${RING}|a:M9.4 9.6a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 1.9|f:O12 16.9 1.15`;
export const alert = `b:${RING}|a:M12 7.3v5.6|f:O12 16.4 1.15`;
export const warning = 'b:M10.4 4.6a1.9 1.9 0 0 1 3.2 0l7 12.2a1.9 1.9 0 0 1-1.6 2.8H5a1.9 1.9 0 0 1-1.6-2.8z|a:M12 9.3v4.4|f:O12 16.6 1.1';
export const more = 'i:O5.5 12 1.6;O18.5 12 1.6|f:O12 12 1.6';
export const grip = 'i:O9 6 1.4;O15 6 1.4;O9 18 1.4;O15 18 1.4|f:O9 12 1.4;O15 12 1.4';
export const lines2 = 'M4.5 9h15|a:M4.5 15h15';
export const lines3 = 'M4.5 7h15M4.5 17h15|a:M4.5 12h15';
export const lines4 = 'M4.5 6h15M4.5 18h15|a:M4.5 10h15M4.5 14h15';
export const textLeft = 'M4.5 6h15M4.5 18h11|a:M4.5 12h8';
export const textCenter = 'M4.5 6h15M6.5 18h11|a:M8 12h8';
export const textRight = 'M4.5 6h15M8.5 18h11|a:M11.5 12h8';
export const search = `${LENS}|a:M7.6 10.5a2.9 2.9 0 0 1 2.9-2.9`;
export const zoomIn = `${LENS}|a:M10.5 7.8v5.4M7.8 10.5h5.4`;
export const zoomOut = `${LENS}|a:M7.8 10.5h5.4`;
export const loader = `t:${RING}|a~spin(12 12):M12 3.5a8.5 8.5 0 0 1 8.5 8.5`;
export const swapH = 'M4 8.5h15.5M15.5 4.5l4 4-4 4|a:M20 15.5H4.5M8.5 11.5l-4 4 4 4';
export const swapV = 'M8.5 20V4.5M4.5 8.5l4-4 4 4|a:M15.5 4v15.5M11.5 15.5l4 4 4-4';
export const shuffle = 'M3.5 17.5h2.8c4.7 0 5.6-11 10.5-11h3.2M17.3 3.7 20 6.5l-2.7 2.8|a:M3.5 6.5h2.8c1.6 0 2.8 1.2 3.7 2.7M13.8 15c.9 1.5 1.9 2.5 3.4 2.5H20M17.3 14.7l2.7 2.8-2.7 2.8';
export const undo = '=undo|{redo:0 0 0 -1 1}(12 12):M4.5 9.5h9.3a5.4 5.4 0 0 1 0 10.8H9|a{redo:0 0 0 -1 1}(12 12):M9 4.8 4.3 9.5 9 14.2';
export const rotate = '=cw|{ccw:0 0 0 -1 1}(12 12):M20 12a8 8 0 1 1-2.6-5.9l2.5 2.3|a{ccw:0 0 0 -1 1}(12 12):M20 3.9v4.6h-4.6';
export const repeat = 'M4.5 12v-1.5A3.5 3.5 0 0 1 8 7h11.5M16.5 4l3 3-3 3|a:M19.5 12v1.5A3.5 3.5 0 0 1 16 17H4.5M7.5 14l-3 3 3 3';
export const expand = '=out|M9.8 14.2l-5.6 5.6M14.2 9.8l5.6-5.6|a[out]:M14 4h6v6M10 20H4v-6|a[in]:M19.5 9.5h-5v-5M4.5 14.5h5v5';
export const fullscreen = `${CORNERS}|a:R9 9 6 6 1.5`;
export const resize = 'R4 4 8.5 8.5 2|M16.5 4H18a2 2 0 0 1 2 2v2M4 16.5V18a2 2 0 0 0 2 2h2|a:M14.5 14.5l5.3 5.3M20 15v5h-5';
export const move = 'M12 4v16M4 12h16|a:M9.3 6.2 12 3.5l2.7 2.7M9.3 17.8l2.7 2.7 2.7-2.7M6.2 9.3 3.5 12l2.7 2.7M17.8 9.3l2.7 2.7-2.7 2.7';
export const crop = 'M7 3v12.5A1.5 1.5 0 0 0 8.5 17H21|a:M3 7h12.5A1.5 1.5 0 0 1 17 8.5V21';
export const flipH = '=h|t{v:0 0 90}(12 12):M12 3.5v17|{v:0 0 90}(12 12):M9 7v10H3.7z|a{v:0 0 90}(12 12):M15 7v10h5.3z';
export const toEdge = '=up|{down:0 0 180}(12 12):M5 4.5h14|a{down:0 0 180}(12 12):M12 20V8.7M7.3 13.3 12 8.6l4.7 4.7';
export const alignEdge = '=left|{right:0 0 180;top:0 0 90;bottom:0 0 -90}(12 12):M4.5 3.5v17;R8 5.5 12 4.5 1.2|a{right:0 0 180;top:0 0 90;bottom:0 0 -90}(12 12):R8 14 7 4.5 1.2';
export const alignMid = '=x|{y:0 0 90}(12 12):M12 3v2.5M12 10v4M12 18.5V21;R5 5.5 14 4.5 1.2|a{y:0 0 90}(12 12):R8 14 8 4.5 1.2';
export const enter = 'M19.5 5v6.5a3 3 0 0 1-3 3H5|a:M9.5 9.8 4.8 14.5l4.7 4.7';
export const external = 'b:M12.5 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-5.5|a:M15 3.5h5.5V9M20.2 3.8l-8.7 8.7';
export const share = 'M8.8 10.8l6.4-3.7M8.8 13.2l6.4 3.7|O17.5 5.8 2.6;O17.5 18.2 2.6|a:O6.5 12 2.6';
export const link = '=on|{off:1.4 -1.4}:M10.6 6.5l1.5-1.6a4.2 4.2 0 0 1 6 6l-2.6 2.6a4.2 4.2 0 0 1-5.3.5|a{off:-1.4 1.4}:M13.4 17.5l-1.5 1.6a4.2 4.2 0 0 1-6-6l2.6-2.6a4.2 4.2 0 0 1 5.3-.5|r[off]:M5 8.2 3.2 7.6M8.2 5 7.6 3.2M19 15.8l1.8.6M15.8 19l.6 1.8';
export const signIn = '=in|b:M11 4.5h6A2.5 2.5 0 0 1 19.5 7v10a2.5 2.5 0 0 1-2.5 2.5h-6|a{out:0 0 180}(8.8 12):M3 12h11M10.2 8l4 4-4 4';
export const panel = '=open|b:R3.5 4.5 17 15 2.5|M9.3 4.5v15|a{close:0 0 180}(14.9 12):M13.5 9l2.9 3-2.9 3';
export const panelTop = 'b:R3.5 4.5 17 15 2.5|a:M3.5 9.5h17';
export const sliders = 'M4 7h3M12 7h8M4 17h8M17 17h3|a:O9.5 7 2.4;O14.5 17 2.4';
export const cursor = 'b:M5 4.3l14.2 5.6-6.1 2.6-2.6 6.2z|a:M14.5 14.5l4.7 4.7';
export const locate = `O12 12 6.3|M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3|f:O12 12 1.9`;

// ---- on / off, play, theme --------------------------------------------------------------------
export const heart = `=off|b:${HEART}|f[on]:${HEART}|a[off]:M7.3 10a1.9 1.9 0 0 1 1.7-2`;
export const star = `=off|b:${STAR}|f[on]:${STAR}`;
export const bookmark = '=off|b:M7.5 3.8h9A1.5 1.5 0 0 1 18 5.3v14.9l-6-4-6 4V5.3a1.5 1.5 0 0 1 1.5-1.5z|f[on]:M7.5 3.8h9A1.5 1.5 0 0 1 18 5.3v14.9l-6-4-6 4V5.3a1.5 1.5 0 0 1 1.5-1.5z|a[off]:M9.5 8.5h5';
export const pin = '=off|b:M8.5 3.7h7M9.8 3.7v5.1l-3.3 3.6v1.8h11v-1.8l-3.3-3.6V3.7|f[on]:M9.8 3.7v5.1l-3.3 3.6v1.8h11v-1.8l-3.3-3.6V3.7z|a:M12 14.2v6.3';
export const eye = `=on|b:M2.8 12C4.7 8 8 5.8 12 5.8S19.3 8 21.2 12c-1.9 4-5.2 6.2-9.2 6.2S4.7 16 2.8 12z|a{off:0 0 0 .7}(12 12):O12 12 2.8|[off]:${SLASH}`;
export const lock = '=locked|b:R5 10.5 14 10 2.5|{open:0 0 24}(16 10.5):M8 10.5V7.7a4 4 0 0 1 8 0v2.8|a:M12 14.3v2.4';
export const play = '=play|b[play]:M7.5 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L8.7 4.5a.8.8 0 0 0-1.2.7z|a[pause]:M8.5 5.5v13M15.5 5.5v13|a[stop]:R6 6 12 12 2.5|f[stop]:R6 6 12 12 2.5';
export const theme = '=light|b[light]{dark:0 0 0 .6}(12 12):O12 12 4|a[light]{dark:0 0 60 .5}(12 12):M12 3v1.8M12 19.2V21M3 12h1.8M19.2 12H21M5.6 5.6l1.3 1.3M17.1 17.1l1.3 1.3M5.6 18.4l1.3-1.3M17.1 6.9l1.3-1.3|b[dark]{light:0 0 -40 .6}(12 12):M19.8 14.4A8.2 8.2 0 1 1 9.6 4.2a6.5 6.5 0 0 0 10.2 10.2z|f[dark]{light:0 0 0 .3}(17.5 6):M17.5 3c.3 2 1 2.7 3 3-2 .3-2.7 1-3 3-.3-2-1-2.7-3-3 2-.3 2.7-1 3-3z';
export const contrast = `${RING}|f:M12 3.5a8.5 8.5 0 0 1 0 17z`;

// ---- printer, connection, sync ----------------------------------------------------------------
export const printer = [
  '=idle|M7.5 9V5A1.5 1.5 0 0 1 9 3.5h6A1.5 1.5 0 0 1 16.5 5v4',
  'b:M7.5 17H6a2.5 2.5 0 0 1-2.5-2.5v-3A2.5 2.5 0 0 1 6 9h12a2.5 2.5 0 0 1 2.5 2.5v3A2.5 2.5 0 0 1 18 17h-1.5',
  '~feed[printing]:M7.5 13.8h9V19a1.5 1.5 0 0 1-1.5 1.5H9A1.5 1.5 0 0 1 7.5 19z',
  'a[idle printing]~feed[printing]:M10 17.2h4',
  'a[done]:M9.8 17.2l1.6 1.6 2.9-3.1',
  'r[error]:M10.5 15.8l3 3M13.5 15.8l-3 3',
  'f[idle printing done connecting]~pulse[connecting printing]:O17.4 11.7 1',
  't[off]:O17.4 11.7 .5',
].join('|');
export const printerLite = '=idle|~feed[printing]:M6.5 14.5V19A1.5 1.5 0 0 0 8 20.5h8a1.5 1.5 0 0 0 1.5-1.5v-4.5|M6.5 9.5V5A1.5 1.5 0 0 1 8 3.5h8A1.5 1.5 0 0 1 17.5 5v4.5|b:R2.8 9.5 18.4 5 2.4|f:O17.9 12 1|a[idle printing]~feed[printing]:M9.7 17.5h4.6|a[done]:M9.8 17.3l1.5 1.5 2.8-3';
export const bluetooth = `=idle|M7.2 7.6l9.6 8.6-4.8 4.3v-17l4.8 4.3-9.6 8.6|f[idle]:O4.6 12 1.1;O19.4 12 1.1|a[searching on]~pulse[searching]:M19 9.3a5 5 0 0 1 0 5.4M5 9.3a5 5 0 0 0 0 5.4|r[error]:M18 3.8l3 3M21 3.8l-3 3|r[off]:${SLASH}`;
export const sync = `=idle|~spin[syncing](12 12):M19.8 10.5a8 8 0 0 0-14-3.8L4 8.6M4 4.2v4.4h4.4M4.2 13.5a8 8 0 0 0 14 3.8l1.8-1.9M20 19.8v-4.4h-4.4|f[idle]:O12 12 1.4|a[ok]:M9.2 12.2l1.9 1.9 3.7-3.8|r[error]:M12 9.2v3.2|q[error]:O12 15.1 1.1|[off]:${SLASH}`;
export const cloud = `=idle|${CLOUD}|a[idle]:M9.5 14.8h5|a[up]:M12 16v-4.4M9.9 13.5l2.1-2.1 2.1 2.1|a[down]:M12 11.4v4.4M9.9 13.9l2.1 2.1 2.1-2.1|a[ok]:M9.3 13.7l1.9 1.9 3.5-3.7|[off]:${SLASH}`;
export const drive = 'M3.5 13.5 6.2 6a1.5 1.5 0 0 1 1.4-1h8.8a1.5 1.5 0 0 1 1.4 1l2.7 7.5|b:R3.5 13.5 17 6.5 2|M7 16.8h4|f:O16.8 16.8 1.1';
export const download = `=idle|${TRAY}|a[idle]{done:0 3 0;busy:0 3 0}:M12 3.5v11.3M7.6 10.4l4.4 4.4 4.4-4.4|a[done]:M7.2 9.6l3.5 3.5 6.3-6.8|a[busy]~spin(12 9):M12 4a5 5 0 1 1-5 5`;
export const upload = `=idle|${TRAY}|a[idle]{done:0 -3 0;busy:0 -3 0}:M12 15V3.8M7.6 8.2 12 3.8l4.4 4.4|a[done]:M7.2 9.6l3.5 3.5 6.3-6.8|a[busy]~spin(12 9):M12 4a5 5 0 1 1-5 5`;
export const copy = '=idle|b:R8.5 8.5 12 12 2.5|a:M5.5 15.5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2|a[done]:M11.2 14.7l2.3 2.3 4.3-4.7';
export const wifi = `=on|{off:0 0 0}:M3.2 9.6a12.8 12.8 0 0 1 17.6 0M6.5 13.1a8 8 0 0 1 11 0|a:M9.7 16.5a3.5 3.5 0 0 1 4.6 0|f:O12 19.4 1.2|[off]:${SLASH}`;
export const signal = 'M4.5 17v3M9.5 13v7M14.5 9v11|a:M19.5 4.5V20';
export const waves = '=idle|f:O12 12 2|a~pulse[searching]:M8.6 15.4a4.8 4.8 0 0 1 0-6.8M15.4 8.6a4.8 4.8 0 0 1 0 6.8|M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8';
export const plug = `=on|b{off:0 -1.5}:M8.5 3.5V8M15.5 3.5V8M6 8h12v2.5a6 6 0 0 1-12 0z|a{off:0 1.5}:M12 16.5v4|r[off]:M4 15.5l2.5 2.5M6.5 15.5 4 18`;
export const cable = 'R3.5 4 6 5 1.2|M6.5 9v5.5a5 5 0 0 0 5 5h0a5 5 0 0 0 5-5V13|a:R13.5 7.5 6 5.5 1.2;M15.5 7.5V5M17.5 7.5V5';
export const usb = 'M12 17V4.5M12 14l-4.5-2.5V8.8M12 11.5l4.5-2.3V7.5|M9.8 6.3 12 3.5l2.2 2.8|f:O12 18.7 2.2;O7.5 8 1.5|i:R15 5 3 3 .6';
export const battery = '=full|b:R2.8 7.5 16.4 9 2.6|M21.4 10.6v2.8|f[full]:R5.2 9.9 11.6 4.2 1|f[half]:R5.2 9.9 6 4.2 1|q[low]:R5.2 9.9 2.8 4.2 1|a[charging]~pulse[charging]:M11.8 8.9 9 12.2h4l-2.8 3.1';
export const cpu = 'b:R6 6 12 12 2.5|M9.5 6V3.3M14.5 6V3.3M9.5 20.7V18M14.5 20.7V18M6 9.5H3.3M6 14.5H3.3M20.7 9.5H18M20.7 14.5H18|a:R9.8 9.8 4.4 4.4 1';
export const server = 'b:R4 4 16 7 2;R4 13 16 7 2|f:O7.8 7.5 1.1;O7.8 16.5 1.1|M12 7.5h4.5M12 16.5h4.5';

// ---- papers and PDF tools ---------------------------------------------------------------------
export const create = 'b:R3.5 3.5 17 17 5|a:M12 8v8M8 12h8';
export const page = `${DOC}|a:${FOLD}`;
export const doc = `${DOC}|${FOLD}|a:M8.5 13h7M8.5 16.5h4.5`;
export const docs = 'b:M9.5 3.5h6.7L20 7.3V15a2 2 0 0 1-2 2H9.5a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2z|M15.8 3.7v3.8h4|a:M4 7.5v11a2 2 0 0 0 2 2h9';
export const docPlus = `${DOC}|${FOLD}|a:M12 11.7v6.2M8.9 14.8h6.2`;
export const docMinus = `${DOC}|${FOLD}|a:M8.9 14.8h6.2`;
export const docDown = `${DOC}|${FOLD}|a:M12 11.3v6.3M9.4 15l2.6 2.6 2.6-2.6`;
export const docUp = `${DOC}|${FOLD}|a:M12 17.8v-6.3M9.4 14.1l2.6-2.6 2.6 2.6`;
export const docCheck = `${DOC}|${FOLD}|a:M8.9 14.8l2.2 2.2 4.1-4.4`;
export const docSearch = `${DOC}|${FOLD}|a:O11.3 14.2 2.6;M13.2 16.1l2.1 2.1`;
export const docHelp = `${DOC}|${FOLD}|a:M10 13a2 2 0 1 1 2.8 1.8c-.6.3-.8.6-.8 1.1|f:O12 18 .95`;
export const docInfo = `${DOC}|${FOLD}|a:M12 14.4v3.5|f:O12 11.9 1`;
export const docLock = `${DOC}|${FOLD}|f:R8.8 13.8 6.4 4.4 1.1|a:M10.2 13.6v-1a1.8 1.8 0 0 1 3.6 0v1`;
export const docCode = `${DOC}|${FOLD}|a:M10.2 12.3 8 14.8l2.2 2.5M13.8 12.3l2.2 2.5-2.2 2.5`;
export const docMark = `${DOC}|${FOLD}|a:M8 17.6v-4.8l2.2 2.5 2.2-2.5v4.8M15.4 12.8v4.6M13.9 16l1.5 1.6 1.5-1.6`;
export const docWord = `${DOC}|${FOLD}|a:M8.2 12.6l1.6 5 2.2-4.2 2.2 4.2 1.6-5`;
export const docType = `${DOC}|${FOLD}|a:M9 13.2v-1.1h6v1.1M12 12.1v5.7M10.8 17.8h2.4`;
export const docSheet = `${DOC}|${FOLD}|a:R8 11.8 8 6 .8;M8 14.8h8M12 11.8v6`;
export const docImage = `${DOC}|${FOLD}|a:M7.8 17.8l2.7-3.2 2.1 2.3 1.4-1.5 2.2 2.4|f:O14.4 12.4 1.1`;
/*
 * Files by kind. Small, they show one sign; from 24 dp up in a StoryIcon the kind is written on them (story.ts).
 * The "=name" in front only keeps each drawing's text different, so it finds its own story.
 */
const kindOf = (name: string, sign: string) => `=${name}|${DOC}|${FOLD}|a:${sign}`;
const SIGN = {
  pdf: 'M9.8 18v-6.2h2.7a1.9 1.9 0 0 1 0 3.8H9.8', word: 'M8.2 12.4l1.6 5 2.2-4.2 2.2 4.2 1.6-5', excel: 'M9.4 12l5.2 5.8M14.6 12l-5.2 5.8', ppt: 'R8 11.8 8 4.4 .8;M12 16.2V18.4',
  jpg: 'M7.8 17.8l2.7-3.2 2.1 2.3 1.4-1.5 2.2 2.4', txt: 'M9 13.2v-1.1h6v1.1M12 12.1v5.7M10.8 17.8h2.4', csv: 'R8 11.8 8 6 .8;M8 14.8h8M12 11.8v6', html: 'M10.2 12.3 8 14.8l2.2 2.5M13.8 12.3l2.2 2.5-2.2 2.5',
  svg: 'O10.2 13.6 2;R11.8 14.2 4 4 .6', epub: 'M12 13c-1-.7-2.3-.9-4-.9v5.4c1.7 0 3 .2 4 .9 1-.7 2.3-.9 4-.9v-5.4c-1.7 0-3 .2-4 .9v5.4', md: 'M8 17.6v-4.8l2.2 2.5 2.2-2.5v4.8M15.4 12.8v4.6M13.9 16l1.5 1.6 1.5-1.6', odt: 'M8.5 12.5h7M8.5 15h7M8.5 17.5h4',
};
export const filePdf = kindOf('pdf', SIGN.pdf);
export const fileWord = kindOf('word', SIGN.word);
export const fileExcel = kindOf('excel', SIGN.excel);
export const filePpt = kindOf('ppt', SIGN.ppt);
export const fileJpg = kindOf('jpg', SIGN.jpg);
export const fileTxt = kindOf('txt', SIGN.txt);
export const fileCsv = kindOf('csv', SIGN.csv);
export const fileHtml = kindOf('html', SIGN.html);
export const fileZip = kindOf('zip', 'M12 11.5v1.4M12 14.2v1.4M12 16.9v1.4');
export const wordToPdf = kindOf('wordToPdf', SIGN.word);
export const excelToPdf = kindOf('excelToPdf', SIGN.excel);
export const pptToPdf = kindOf('pptToPdf', SIGN.ppt);
export const jpgToPdf = kindOf('jpgToPdf', SIGN.jpg);
export const txtToPdf = kindOf('txtToPdf', SIGN.txt);
export const htmlToPdf = kindOf('htmlToPdf', SIGN.html);
export const svgToPdf = kindOf('svgToPdf', SIGN.svg);
export const epubToPdf = kindOf('epubToPdf', SIGN.epub);
export const mdToPdf = kindOf('mdToPdf', SIGN.md);
export const rtfToPdf = kindOf('rtfToPdf', SIGN.txt);
export const odtToPdf = kindOf('odtToPdf', SIGN.odt);
export const pdfToWord = kindOf('pdfToWord', SIGN.word);
export const pdfToPpt = kindOf('pdfToPpt', SIGN.ppt);
export const pdfToTxt = kindOf('pdfToTxt', SIGN.txt);
export const pdfToJpg = kindOf('pdfToJpg', SIGN.jpg);
/** Joined sheets with the black mark at the tear line. */
export const blackMark = 'b:R5 3 14 18 1.8|M5.5 12.8h1.8M9.2 12.8h1.8M13 12.8h1.8M16.7 12.8h1.8|i:R12.6 8.8 5 2.4 .4|a:M8 6.5h5M8 16.8h6';
export const sheetA4 = `=sheet|b:R4.5 3 15 18 2.2|a:M7.3 14.6 9.5 9l2.2 5.6M8.1 13h2.8M16 14.6V9l-3 4h4.2`;
export const docZip = `${DOC}|${FOLD}|a:M9.5 5.8v1.3M9.5 9.2v1.3;R8 13 3 4 1.2`;
export const docSign = `${DOC}|${FOLD}|M8.5 11.8h4|a:M8 17.4c1-2.4 2-2.6 2.2-1 .2 1.5 1 .4 1.8-.5.7-.8 1.2-.3 1.3.4.1.7.7.9 2.4.3`;
export const docPen = 'b:M10.5 20.5H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h6.5L19 9v1.2|M13.5 3.5V9H19|M8.5 12.8h4|a:M12.4 20.6l.6-2.9 5.3-5.3a1.6 1.6 0 0 1 2.3 2.3l-5.3 5.3z';
export const docDrop = `${DOC}|${FOLD}|a:M12 11.2c1.8 2.1 2.7 3.3 2.7 4.5a2.7 2.7 0 0 1-5.4 0c0-1.2.9-2.4 2.7-4.5z`;
export const docRupee = `${DOC}|${FOLD}|a:M9 11.8h6M9 14h6M9 11.8h1.8a2.2 2.2 0 0 1 0 4.4H9.4l3.4 2.6`;
export const merge = 'b:M10.5 4.5H6A2.5 2.5 0 0 0 3.5 7v10A2.5 2.5 0 0 0 6 19.5h4.5|b:M13.5 4.5H18A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5h-4.5|a:M6.3 12h4.4M8.6 9.7l2.3 2.3-2.3 2.3M17.7 12h-4.4M15.4 9.7 13.1 12l2.3 2.3';
export const split = 'b:M9.5 4.5H6A2.5 2.5 0 0 0 3.5 7v10A2.5 2.5 0 0 0 6 19.5h3.5|b:M14.5 4.5H18A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5h-3.5|M12 3v2.6M12 8.4V11M12 13.4V16M12 18.6v2.6|a:M9.4 12H6.6M8.2 9.8 6 12l2.2 2.2M14.6 12h2.8M15.8 9.8 18 12l-2.2 2.2';
export const compress = 'b:R4.5 8.8 15 6.4 1.8|M8 12h8|a:M12 2.5v3.7M9.6 4l2.4 2.4L14.4 4M12 21.5v-3.7M9.6 20l2.4-2.4 2.4 2.4';
export const fitPage = `${PAGE}|a:M8.5 10.5V7H12M15.5 13.5V17H12M8.7 7.2l6.6 9.6`;
export const nUp = `${PAGE}|M12 3.5v17M5 12h14|f:R7 5.6 3 4.3 .7`;
export const booklet = 'b:M12 6.3c-2-1.4-4.8-1.8-8.5-1.8v13c3.7 0 6.5.4 8.5 1.8 2-1.4 4.8-1.8 8.5-1.8v-13c-3.7 0-6.5.4-8.5 1.8z|a:M12 8.5v1.8M12 14v1.8';
export const organize = 'b:R3.5 9.5 7 9.5 1.6;R13.5 9.5 7 9.5 1.6|a:M7 6.3c2.6-2.9 7.4-2.9 10 0M17.3 3.2v3.3H14';
export const rotatePage = 'b:R3.8 10 10.4 10.5 2|a:M9 4.5h5a5 5 0 0 1 5 5v2.3M16.2 9.3l2.8 2.8 2.8-2.8';
export const redact = `${PAGE}|M8.5 7.8h7M8.5 16.4h4|f:R7.8 10.3 8.4 3.4 .8`;
export const pageNumber = `${PAGE}|M8.5 7.6h7|a:M10.3 13.2l2-1.3v5.8M10.3 17.7h4`;
export const headFoot = `${PAGE}|t:M8.5 12h7|a:M8.3 7.2h7.4M8.3 16.8h7.4`;
export const flatten = 'b:M12 11l8.2 4-8.2 4-8.2-4z|M4 20.8h16|a:M12 2.8v5M9.4 5.6 12 8.2l2.6-2.6';
export const compare = 'b:R3.5 4.5 7 15 1.8;R13.5 4.5 7 15 1.8|M6 9h2M6 12.5h2M16 9h2|a:M15.7 12.5h2.6M15.7 15.5h2.6';
export const convert = 'R3.5 3.5 8 10 1.8|b:R12.5 10.5 8 10 1.8|a:M15 4.6h2a2.3 2.3 0 0 1 2.3 2.3v1M17.2 5.9l2.1 2.1 2.1-2.1|a:M9 19.4H7a2.3 2.3 0 0 1-2.3-2.3v-1M6.8 18.1 4.7 16l-2.1 2.1';
export const extractImage = 'b:M20.5 12.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5h6|M3.8 16.4l4.3-4.2a1.5 1.5 0 0 1 2.1 0l6.3 6.4|a:M18 10V3.8M15.4 6.2 18 3.6l2.6 2.6';
export const a4 = 'b:R4.5 3 15 18 2.2|a:M7.3 14.6 9.5 9l2.2 5.6M8.1 13h2.8M16 14.6V9l-3 4h4.2';
export const paperRoll = 'b:M7.5 3.5h9.4c2 0 3.6 2 3.6 4.5v12.2l-2.2-1.4-2.2 1.4-2.2-1.4-2.2 1.4V9.2|O7.5 8 4.5|a:O7.5 8 1.3;M14.8 11.2h2.6M14.8 14.4h2.6';
export const ruled = `${PAGE}|M10 8h6.2M10 12h6.2M10 16h6.2|a:M8 3.5v17`;
export const bubbles = `${PAGE}|O14.9 7.9 1.5;O9.1 12 1.5;O14.9 16.1 1.5|f:O9.1 7.9 2.1;O14.9 12 2.1;O9.1 16.1 2.1`;
export const calibrate = 'b:M11.5 20.5H6a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v2|M7.3 8h4.4M7.3 11.5h2.7|a:R13.5 10.5 6 10.5 1.2;M13.5 13.5h2.3M13.5 16h3M13.5 18.5h2.3';
export const blueprint = 'b:R3.5 3.5 17 13 1.8|M10 3.5v5M10 12v4.5M3.5 10h6.5M14.5 10h6|a:M3.5 20.3h17M3.5 18.8v3M20.5 18.8v3';
export const clipboard = 'b:R5 5 14 15.5 2.2|a:R8.8 3 6.4 4 1.3|M8.8 11.5h6.4M8.8 15h4';
export const clipboardCopy = 'b:R5 5 14 15.5 2.2|R8.8 3 6.4 4 1.3|a:M15.5 13.5H9M11.5 11 9 13.5l2.5 2.5';
export const clipboardSign = 'b:R5 5 14 15.5 2.2|R8.8 3 6.4 4 1.3|a:M8.3 16.3c1-2.6 2-2.8 2.2-1.1.2 1.5 1 .4 1.8-.5.7-.8 1.2-.3 1.3.4.1.7.7.9 2.3.3';
export const folder = 'b:M3.5 17.5v-11A2 2 0 0 1 5.5 4.5h3.7l2.3 2.7h7a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z|a:M3.5 11h17';
export const folderAdd = 'b:M3.5 17.5v-11A2 2 0 0 1 5.5 4.5h3.7l2.3 2.7h7a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z|a:M12 10.6v5.6M9.2 13.4h5.6';
export const folderMove = 'b:M3.5 17.5v-11A2 2 0 0 1 5.5 4.5h3.7l2.3 2.7h7a2 2 0 0 1 2 2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z|a:M8.4 13.4h6.8M12.6 10.8l2.6 2.6-2.6 2.6';
export const receipt = 'b:M6 3.5h12v17l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z|M9 8h6M9 15h3|a:M9 11.5h6';
export const rent = 'M2.8 10.8 9.6 4.5l6.8 6.3|M5 9v8a2 2 0 0 0 2 2h2.5|b:R12 11 9 10 1.8|a:M14.3 13.4h4.4M14.3 15.4h4.4M14.3 13.4h1.3a2 2 0 0 1 0 4h-1l2.7 2.2';
export const certificate = 'b:M11 17H5.5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V10|M7 8.5h7.5M7 12h4|a:O16.5 14.3 3;M14.7 17v4.2l1.8-1.2 1.8 1.2V17';
export const flashcards = 'b:R3.5 9 13.5 10.5 2.2|a:M7 5.8h11.3a2.2 2.2 0 0 1 2.2 2.2v8|M7 14.2h6.5';
export const news = 'b:M3.8 5h13v13.2a2.2 2.2 0 0 0 2.2 2.3H6a2.2 2.2 0 0 1-2.2-2.3z|M16.8 9.5h3.4v8.7a2.2 2.2 0 0 1-1.2 2|a:R7 8.2 3.8 3.8 .8|M13.4 8.5h.4M13.4 11.7h.4M7 15h6.8M7 17.6h4.5';

// ---- pictures and scanning --------------------------------------------------------------------
export const photo = `b:R3.5 4.5 17 15 3|f:O15.6 9 1.7|${MOUNTAINS}`;
export const photos = 'b:R7 3.5 13.5 13 2.6|f:O16.3 7.6 1.4|M7.3 14l3-3.1a1.3 1.3 0 0 1 1.9 0l4.6 5|a:M3.5 8v9.5a3 3 0 0 0 3 3H16';
export const photoPlus = 'b:M20.5 12v5a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5h6.5|M3.8 16.4l4.3-4.2a1.5 1.5 0 0 1 2.1 0l6.3 6.4|a:M18 3.2v6.4M14.8 6.4h6.4';
export const photoDown = 'b:M20.5 12v5a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5h6.5|M3.8 16.4l4.3-4.2a1.5 1.5 0 0 1 2.1 0l6.3 6.4|a:M18 3v6.4M15.4 7l2.6 2.6L20.6 7';
export const photoOff = `t:R3.5 4.5 17 15 3|${MOUNTAINS}|a:${SLASH}`;
export const camera = 'b:M8.3 6.5 9.6 4.6A1.5 1.5 0 0 1 10.8 4h2.4a1.5 1.5 0 0 1 1.2.6l1.3 1.9H18a2.5 2.5 0 0 1 2.5 2.5v8a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V9A2.5 2.5 0 0 1 6 6.5z|a:O12 12.8 3.4';
export const collage = 'b:R3.5 3.5 8.5 17 2;R14 13 6.5 7.5 2|a:R14 3.5 6.5 7.5 2';
export const poster = 'b:R3.5 3.5 17 17 2|t:M12 3.5v17M3.5 12h17|a:M13.8 6.5h3.7v3.7M17.3 6.7l-4 4M10.2 17.5H6.5v-3.7M6.7 17.3l4-4';
export const scan = `${CORNERS}|a:M6.8 12h10.4`;
export const scanText = `${CORNERS}|M8 9h8M8 15h5|a:M8 12h8`;
export const qr = 'R3.5 3.5 6.5 6.5 1.6;R14 3.5 6.5 6.5 1.6;R3.5 14 6.5 6.5 1.6|f:R14 14 2.8 2.8 .7;R17.8 17.8 2.8 2.8 .7;R17.8 14 2.8 2.8 .7|i:O6.75 6.75 1.1;O17.25 6.75 1.1;O6.75 17.25 1.1';
export const barcode = 'M4 5.5v13M7.5 5.5v13M16 5.5v13M20 5.5v13|a:M11.8 5.5v13|t:M13.8 5.5v13';
export const idCard = 'b:R2.8 5 18.4 14 2.6|O8.3 10.3 2.1|M5 16c.6-1.8 1.8-2.6 3.3-2.6s2.7.8 3.3 2.6|a:M14.3 10h3.9M14.3 13.8h2.6';
export const idPhoto = 'b:R6 3.5 12 17 2.2|a:O12 9.6 2.7;M7.8 17.6c.6-2.7 2.2-3.8 4.2-3.8s3.6 1.1 4.2 3.8|M3 7.5v-3M3 19.5v-3M21 7.5v-3M21 19.5v-3';
export const visitingCard = 'b:R2.8 6 18.4 12 2.2|M6.3 10.2h6M6.3 13.8h4|a:O16.5 12 2';
export const creditCard = 'b:R2.8 5.5 18.4 13 2.4|M2.8 10h18.4|a:M6.3 14.5h4';

// ---- drawing and editing ----------------------------------------------------------------------
export const pencil = 'b:M15 4.4a2 2 0 0 1 2.9 0l1.7 1.7a2 2 0 0 1 0 2.9L9.3 19.3l-4.9.9.9-4.9z|M13.2 6.3l4.5 4.5|a:M14 20.3h6.5';
export const edit = 'M11.5 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-4.5|a:M17.3 3.7a1.9 1.9 0 0 1 2.9 2.7l-7.6 7.8-3.6.8.8-3.6z';
export const penLine = 'M14.5 4.5a2 2 0 0 1 2.8 0l1.7 1.7a2 2 0 0 1 0 2.8L10 18l-4.4.9.9-4.5z|a:M3.5 21c3-1.4 5 .9 8 0s5-1.4 9-.2';
export const nib = 'b:M12 21l-5.5-9L10 4.5h4l3.5 7.5z|M12 21v-7|a:O12 11.6 1.8|M8.8 3h6.4';
export const signature = 'M4 20.3h16|a:M3.5 15.5c3.5-1 6.8-6.3 6.3-9.3-.3-1.8-2.4-1.2-2.8 1.6-.6 4 .4 8 2.6 7.2 1.7-.6 2.2-3.7 3.4-3.6 1.1.1.2 2.9 1.5 3 1.2 0 1.4-1.9 2.4-1.8.9 0 .6 1.6 3.6 1.4';
export const brush = 'b:M19.8 4.2c-.9-.9-2.3-.7-3.2.1L9.3 11.4l3.3 3.3 7.1-7.3c.8-.9 1-2.3.1-3.2z|a:M9.3 11.6c-3 0-4.2 2-4.4 4.3-.1 1.6-.7 2.8-1.7 3.7 4.3 1.3 9.6.4 9.4-4.7z';
export const eraser = 'b:M8.6 19.5 4 14.9a1.6 1.6 0 0 1 0-2.3l8.3-8.3a1.6 1.6 0 0 1 2.3 0l5.2 5.2a1.6 1.6 0 0 1 0 2.3l-7.7 7.7z|M8.2 8.5l7.4 7.4|a:M8.6 19.5h11.9';
export const highlighter = 'b:M9 14.5V11l8-7.3 3.8 3.8L13.5 15.5H10z|M9 14.5 6 17.7h4l1.2-2.2|a:M4 20.8h16';
export const stamp = 'b:M9.8 12.8c.5-2-1.6-3.3-1.6-5.5a3.8 3.8 0 0 1 7.6 0c0 2.2-2.1 3.5-1.6 5.5h2.6a2.4 2.4 0 0 1 2.4 2.4v1.6H4.8v-1.6a2.4 2.4 0 0 1 2.4-2.4z|a:M5.5 20.4h13';
export const scissors = 'M8.3 8.2 20 18.5M8.3 15.8 20 5.5|a:O6 6.5 2.6;O6 17.5 2.6';
export const ruler = 'b:M14.8 3.8a1.5 1.5 0 0 1 2.1 0l3.3 3.3a1.5 1.5 0 0 1 0 2.1L9.2 20.2a1.5 1.5 0 0 1-2.1 0l-3.3-3.3a1.5 1.5 0 0 1 0-2.1z|a:M12 6.6l2.1 2.1M9.3 9.3l3 3M6.6 12l2.1 2.1';
export const palette = 'b:M12 3.5a8.5 8.5 0 0 0 0 17c1.2 0 1.9-.9 1.9-1.9 0-.5-.2-.9-.5-1.3-.3-.3-.5-.8-.5-1.3 0-1 .9-1.9 1.9-1.9h2.1a4 4 0 0 0 4-4.1C20.9 6.9 17 3.5 12 3.5z|f:O7.6 11.6 1.35;O9.5 7.6 1.35;O14 7 1.35;O17.1 10 1.35';
export const paint = 'b:M10.8 4.2l7.4 7.4-6.6 6.6a2 2 0 0 1-2.8 0l-4.6-4.6a2 2 0 0 1 0-2.8z|M8 1.8l3 3M4 12h13.8|f:M20 14.5c1.1 1.6 1.7 2.6 1.7 3.5a1.7 1.7 0 0 1-3.4 0c0-.9.6-1.9 1.7-3.5z';
export const shapes = 'b:M12 3.3l4 6.7H8z|O7.3 16.8 3.6|a:R13.4 13.4 7 7 1.6';
export const text = 'M5 7.5V5h14v2.5M12 5v14|a:M9 19h6';
export const heading = 'M6 5v14M16.5 5v14|a:M6 12h10.5';
export const list = 'M9.5 6.5h10.5M9.5 12h10.5M9.5 17.5h10.5|f:O5 6.5 1.4;O5 12 1.4;O5 17.5 1.4';
export const table = 'b:R3.5 4.5 17 15 2.5|M3.5 14.5h17M10 9.5v10|a:M3.5 9.5h17';
export const field = 'b:R3 7.5 18 9 2.4|M11 12h6|a:M7.3 10.2v3.6';
export const tiles = 'b:R3.5 3.5 7.2 7.2 2;R3.5 13.3 7.2 7.2 2;R13.3 13.3 7.2 7.2 2|a:R13.3 3.5 7.2 7.2 2';
export const grid = 'b:R3.5 3.5 17 17 2.5|M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17|f:R10.4 10.4 3.2 3.2 .5';
export const rows = 'b:R3.5 4 17 4.6 1.6;R3.5 15.4 17 4.6 1.6|a:R3.5 9.7 17 4.6 1.6';
export const layers = 'b:M12 3.8 3.6 8.3l8.4 4.5 8.4-4.5z|M3.6 12.3l8.4 4.5 8.4-4.5|a:M3.6 16.2l8.4 4.5 8.4-4.5';
export const canvas = 'b:R3.5 3.5 17 17 4.5|O15.6 8.3 1.7|a:M6.8 16.2c1.3-2.6 2.6-3.6 3.8-2.2 1.1 1.3 2.2 1.6 3.4.1 1-1.2 2-1.7 3.2-1.2';
export const dashed = 'M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2|a:M11 4h2M11 20h2M4 11v2M20 11v2';
export const triangle = 'b:M12 4.5l8.5 15h-17z';
export const hash = 'M9.7 4 7.7 20M16.3 4l-2 16|a:M4.8 9h15.4M3.8 15h15.4';
export const code = 'M8 6.8 2.8 12 8 17.2M16 6.8l5.2 5.2-5.2 5.2|a:M13.7 5l-3.4 14';
export const trash = 'b:M6.2 6.8l.8 11.8a2 2 0 0 0 2 1.9h6a2 2 0 0 0 2-1.9l.8-11.8|M4.3 6.8h15.4M9 6.8V5.3a1.8 1.8 0 0 1 1.8-1.8h2.4A1.8 1.8 0 0 1 15 5.3v1.5|a:M10.2 10.8v5.8M13.8 10.8v5.8';
export const save = 'b:M6 3.8h10.2l4 4V18a2.2 2.2 0 0 1-2.2 2.2H6A2.2 2.2 0 0 1 3.8 18V6A2.2 2.2 0 0 1 6 3.8z|M8 3.8v4h6.5v-4|a:R7.5 13 9 7.2 1';
export const extractText = 'M4.5 7V5.5h11V7M10 5.5v13M7.8 18.5h4.4|a:M18.5 10.5V19';
export const stencil = 'b:M11 8.5H5.5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2H15a2 2 0 0 0 2-2v-5|M17.4 3.4l3.2 3.2-4.4 4.4-3.2-3.2z|a:M13.8 10.2l-3.4 3.4M6.3 17.3c1.1-1.7 2.1-1.7 3.1-.4.9 1.1 2 1.1 3.1-.1';
export const tattoo = 'b:M4.2 10.4a4.3 4.3 0 0 1 7.8-3.2 4.3 4.3 0 0 1 7.8 3.2M6.6 16C8.7 18.4 12 20.3 12 20.3s3.3-1.9 5.4-4.3|a:M2.8 10.8h18.4l-1.8 2.6 1.8 2.6H2.8l1.8-2.6z';

// ---- time and nature --------------------------------------------------------------------------
export const clock = `b:${RING}|a:M12 7.2V12l3.3 2`;
export const history = 'M4 9.6a8.4 8.4 0 1 1-.3 4|M3.8 4.8v4.9h4.9|a:M12.2 8v4.4l3 1.8';
export const alarm = 'b:O12 13 7.2|M3.3 7.2 6.8 4M20.7 7.2 17.2 4M7 18.6l-1.7 2M17 18.6l1.7 2|a:M12 9.3V13l2.6 1.6';
export const hourglass = 'M6.3 3.5h11.4M6.3 20.5h11.4M8 3.5v3.3c0 2.1 4 3.4 4 5.2s-4 3.1-4 5.2v3.3M16 3.5v3.3c0 2.1-4 3.4-4 5.2s4 3.1 4 5.2v3.3|f:M9.6 19c.3-1.5 1.5-2.3 2.4-2.8.9.5 2.1 1.3 2.4 2.8z';
export const calendar = `${CAL}|f:R7.3 12.3 2.5 2.5 .7;R10.75 12.3 2.5 2.5 .7;R7.3 15.8 2.5 2.5 .7|i:R14.2 12.3 2.5 2.5 .7`;
export const calendarDay = `${CAL}|a:M10.6 13.7l1.9-1.3v5.3`;
export const calendarToday = `${CAL}|f:R12.2 13 4.8 4.6 1.2`;
export const calendarCheck = `${CAL}|a:M8.8 14.9l2.2 2.2 4.2-4.4`;
export const calendarClock = 'b:M11 20.5H6.5A2.5 2.5 0 0 1 4 18V7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v2|M4 9.8h9M8.5 3.2v3.4M15.5 3.2v3.4|a:O16.7 16.3 4.2;M16.7 14.3v2.1l1.4.9';
export const sparkles = `b:M10.5 5.3c.8 4.2 2.6 6 6.8 6.8-4.2.8-6 2.6-6.8 6.8-.8-4.2-2.6-6-6.8-6.8 4.2-.8 6-2.6 6.8-6.8z|f:${SPARK_TR}|f:M18.6 16c.2 1.5.8 2 2.2 2.3-1.5.2-2 .8-2.2 2.2-.3-1.5-.8-2-2.3-2.2 1.5-.3 2-.8 2.3-2.3z`;
export const wand = `b:M3.9 18.1 13.7 8.3l2 2-9.8 9.8a1.4 1.4 0 0 1-2-2z|M11.5 10.5l2 2|f:${SPARK_TR}|a:M10 3v2.4M8.8 4.2h2.4M19.5 13.3v2.4M18.3 14.5h2.4`;
export const flame = 'b:M12 20.7c-3.8 0-6.4-2.6-6.4-6.1 0-2.7 1.5-4.3 3-6C10 7 11 5.5 11 3.3c3 1.5 4.4 3.9 4.2 6.4.8-.4 1.3-1.1 1.5-2 1.1 1.7 1.7 3.7 1.7 5.9 0 4.4-2.6 7.1-6.4 7.1z|a:M12 20.5c-1.7 0-2.8-1.1-2.8-2.7s1.4-2.4 2.8-4.2c1.4 1.8 2.8 2.6 2.8 4.2s-1.1 2.7-2.8 2.7z';
export const bolt = 'b:M13.8 3.3 6.8 13.3h5L10.8 20.7l7.9-10.7h-5.4z|a:M2.8 8h3.7M2.8 17h4.5';
export const drop = 'b:M12 3.6c3.7 4.3 6 7.2 6 10.3a6 6 0 0 1-12 0c0-3.1 2.3-6 6-10.3z|a:M9 14.2a3.1 3.1 0 0 0 2.7 3.1';
export const noInk = `M7.9 8.7c-1.2 1.8-1.9 3.5-1.9 5.2a6 6 0 0 0 10.3 4.2M10.1 5.9c.6-.7 1.2-1.5 1.9-2.3 3.7 4.3 6 7.2 6 10.3v.3|a:${SLASH}`;
export const drops = 'b:M9 7.5c2.9 3.3 4.5 5.5 4.5 7.7a4.5 4.5 0 0 1-9 0C4.5 13 6.1 10.8 9 7.5z|a:M16.8 3.3c2.1 2.4 3.3 4 3.3 5.6a3.2 3.2 0 0 1-4.8 2.8';
export const snow = 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9|a:M9.6 4.5 12 6.7l2.4-2.2M9.6 19.5l2.4-2.2 2.4 2.2';
export const leaf = 'b:M7 17.6C3.3 10.5 8.5 4.3 19.7 4.3 20 15.5 13.5 20.7 7 17.6z|a:M4 20.7c2.5-5 5.7-8.2 10-10.7';
export const flower = 'b:O12 6.9 3;O16.8 10.4 3;O15 16.1 3;O9 16.1 3;O7.2 10.4 3|f:O12 12 2.3';
export const rose = 'b:O12 8.5 5.2|a:M12 9.7a1.3 1.3 0 1 0-1.3-1.3 2.9 2.9 0 0 0 3 2.9 3.2 3.2 0 0 0 1.2-.4|M12 13.7v7M12 19c-1.3-2.2-3.2-2.9-5.2-2.4.5 2.2 2.4 3.2 5.2 2.4';
export const paw = 'b:M12 12.2c2.7 0 5.2 2.6 5.2 5 0 1.7-1.2 2.7-2.8 2.5-1.6-.3-3.2-.3-4.8 0-1.6.2-2.8-.8-2.8-2.5 0-2.4 2.5-5 5.2-5z|a:O5.7 11 1.6;O9.6 6.5 1.8;O14.4 6.5 1.8;O18.3 11 1.6';
export const fish = 'b:M3 12c3.2-5 10-6.3 14-1.6l3.8-3.2v9.6L17 13.6C13 18.3 6.2 17 3 12z|f:O8 11 1.2|a:M12 9.8c1 1.4 1 3 0 4.4';
export const skull = 'b:M12 3.5A7.6 7.6 0 0 0 4.4 11c0 2.5 1.2 4.4 3.1 5.6V19A1.5 1.5 0 0 0 9 20.5h6a1.5 1.5 0 0 0 1.5-1.5v-2.4c1.9-1.2 3.1-3.1 3.1-5.6A7.6 7.6 0 0 0 12 3.5z|f:O9 11.6 1.8;O15 11.6 1.8|M10.5 17.7v2.8M13.5 17.7v2.8';
export const planet = 'b:O12 12 5.6|a:M17 8.5c2.6-.7 4.3-.5 4.7.5.6 1.6-3.2 4.5-8.3 6.5S2.9 18 2.3 16.4c-.4-1 .8-2.4 3-3.9';
export const compass = `b:${RING}|a:M15.9 8.1l-2.4 5.4-5.4 2.4 2.4-5.4z`;
export const music = 'b:O6.9 17.5 2.6;O17 15.5 2.6|M9.5 17.5V6l10.1-2v11.5|a:M9.5 10l10.1-2';
export const atom = 'M12 7.9c4.9 0 8.8 1.8 8.8 4.1s-3.9 4.1-8.8 4.1-8.8-1.8-8.8-4.1 3.9-4.1 8.8-4.1z|{*:0 0 60}(12 12):M12 7.9c4.9 0 8.8 1.8 8.8 4.1s-3.9 4.1-8.8 4.1-8.8-1.8-8.8-4.1 3.9-4.1 8.8-4.1z|{*:0 0 120}(12 12):M12 7.9c4.9 0 8.8 1.8 8.8 4.1s-3.9 4.1-8.8 4.1-8.8-1.8-8.8-4.1 3.9-4.1 8.8-4.1z|f:O12 12 1.7';
export const flask = 'b:M10 3.5v6L4.9 18a1.7 1.7 0 0 0 1.5 2.5h11.2a1.7 1.7 0 0 0 1.5-2.5L14 9.5v-6|M8.3 3.5h7.4|a:M7.4 14.8h9.2|f:O11 17.7 1';
export const feather = 'b:M19.6 4.4c-4-1.5-9 .4-11.2 4-1.5 2.5-1.9 5.3-1.9 9 3.3 0 6.2-.3 9-2.1 3.7-2.3 5.5-7 4.1-10.9z|a:M3.8 20.5 14.5 9.8';

// ---- people, places, work ---------------------------------------------------------------------
export const home = 'M3.5 11 12 4l8.5 7|b:M5.5 9.5V19A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5|a:M9.8 20.5V16a2.2 2.2 0 0 1 4.4 0v4.5';
export const user = 'b:O12 8 3.9|a:M4.6 20.3c.9-3.8 3.7-5.8 7.4-5.8s6.5 2 7.4 5.8';
export const users = 'b:O9 8.2 3.5|M2.7 19.7c.7-3.4 3-5.3 6.3-5.3s5.6 1.9 6.3 5.3|a:M15.6 5a3.5 3.5 0 0 1 0 6.4M17.7 14.8c2 .7 3.2 2.4 3.6 4.9';
export const userPlus = 'b:O9.5 8.2 3.6|M3 19.9c.7-3.5 3.1-5.4 6.5-5.4s5.8 1.9 6.5 5.4|a:M18.5 7.5V14M15.3 10.7h6.4';
export const userCircle = `b:${RING}|a:O12 10 2.7;M6.7 18.4c1-2.3 2.9-3.5 5.3-3.5s4.3 1.2 5.3 3.5`;
export const body = 'b:O12 5 2.2|M12 7.2v6.5M12 13.7 8.5 20.5M12 13.7l3.5 6.8|a:M5.5 10h13';
export const baby = 'b:O12 13 7.7|i:O9.2 12.5 1.2;O14.8 12.5 1.2|M12 5.3c-1.9-.8-1.4-3 .3-2.9 1.3.1 1.5 1.7.4 2|a:M9.3 15.9c1.5 1.5 3.9 1.5 5.4 0';
export const smile = `b:${RING}|i:O9 10 1.2;O15 10 1.2|a:M8.2 14c1.9 2.7 5.7 2.7 7.6 0`;
export const laugh = `b:${RING}|M8 9.8c.7-.9 1.7-.9 2.4 0M13.6 9.8c.7-.9 1.7-.9 2.4 0|a:M7.8 13.3h8.4c-.3 2.5-2 4-4.2 4s-3.9-1.5-4.2-4z`;
export const kids = 'b:O11 13 7.5|i:O8.7 11.5 1.2;O13.3 11.5 1.2|M8 15.2c1.6 1.7 4.4 1.7 6 0|f:M19.3 1.6c.4 2.4 1.2 3.2 3.5 3.5-2.3.4-3.1 1.2-3.5 3.5-.4-2.3-1.2-3.1-3.5-3.5 2.3-.3 3.1-1.1 3.5-3.5z';
export const bot = 'b:R4.5 8 15 11.5 3.5|M12 8V5.5M2.5 12.5v3M21.5 12.5v3|f:O12 4.2 1.4|a:M9 12.3v2M15 12.3v2';
export const hand = 'b:M8 14V6.7a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v5.5M14 10.5V6.2a1.5 1.5 0 0 1 3 0v8.3c0 3.6-2.3 6.2-5.5 6.2-2.7 0-4.2-1.1-5.5-3.4L3.7 13.5c-.9-1.6 1.2-2.9 2.3-1.5L8 14.5|a:M19.8 4.5a6 6 0 0 1 1 3.5';
export const thumbsUp = 'b:M8.5 10.5 11.8 3.8c1.6 0 2.5 1.2 2.3 2.6L13.6 9.5h4.7a2 2 0 0 1 2 2.4l-1.3 6.5a2 2 0 0 1-2 1.6H8.5z|a:M4.5 10.5v9.5';
export const heartCare = `b:${HEART}|a:M6.5 12.3h3l1.5-2.5 2 4.5 1.5-2h3`;
export const gradCap = 'b:M2.5 9.2 12 4.8l9.5 4.4L12 13.6z|M6.5 11.3v4.2c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-4.2|a:M21.5 9.2v5.3|f:O21.5 15.6 1.3';
export const school = 'b:M4 20.5v-7.8l8-4.2 8 4.2v7.8z|M12 8.5V3.3|a:M12 3.5h4.5v2.7H12|M10 20.5v-3.7a2 2 0 0 1 4 0v3.7';
export const building = 'b:M5 20.5V5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 15 5v15.5|M15 10h3a1.5 1.5 0 0 1 1.5 1.5v9M3.5 20.5h17|a:M8.3 7.5h.01M11.7 7.5h.01M8.3 11.3h.01M11.7 11.3h.01|M10 20.5v-4';
export const landmark = 'b:M3.3 9 12 3.8 20.7 9z|M3.5 20.5h17M5.8 9v8.5M18.2 9v8.5|a:M10 9v8.5M14 9v8.5';
export const scales = 'M12 3.8v16.7M8 20.5h8M4.8 7h14.4|b:M4.8 7 2.2 13.2a2.8 2.8 0 0 0 5.2 0z|a:M19.2 7l-2.6 6.2a2.8 2.8 0 0 0 5.2 0z';
export const briefcase = 'b:R3.5 7.5 17 12.5 2.5|M8.8 7.5V6a2 2 0 0 1 2-2h2.4a2 2 0 0 1 2 2v1.5|M3.5 12.7h6.7M13.8 12.7h6.7|a:R10.2 11 3.6 3.5 1';
export const store = 'M5.5 11.5V19A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-7.5|M10 20.5v-3.7a2 2 0 0 1 4 0v3.7|b:M3.5 8.5 5 3.5h14l1.5 5z|a:M3.5 8.5a2.83 2.83 0 0 0 5.67 0 2.83 2.83 0 0 0 5.66 0 2.83 2.83 0 0 0 5.67 0';
export const bag = `=idle|${BAG}|a[idle]:M9.3 14.4c1.5 1.6 3.9 1.6 5.4 0|a[done]:M9 14.9l2.1 2.1 3.9-4.1|a[add]:M12 12.5v5M9.5 15h5`;
export const cart = 'b:M2.8 4.5h2.7l2.2 10.7h10L20 7.5H6.2|f:O9 18.9 1.5;O16.6 18.9 1.5';
export const box = 'b:M12 3.3l7.8 4.2v9L12 20.7l-7.8-4.2v-9z|M4.2 7.5 12 11.7l7.8-4.2M12 11.7v9|a:M8 5.5l7.8 4.2v3.3';
export const truck = 'b:M2.8 6.5h11v10.2H2.8z|M13.8 10h3.7l3.7 3.7v3h-7.4|a:O7 17.5 2.1;O17 17.5 2.1';
export const wallet = 'b:M16.5 6.5v-2a1 1 0 0 0-1-1H6A2.5 2.5 0 0 0 3.5 6v12A2.5 2.5 0 0 0 6 20.5h11.5a2 2 0 0 0 2-2v-10a2 2 0 0 0-2-2H6|a:M20.5 11h-4.3a2.5 2.5 0 0 0 0 5h4.3z';
export const cash = 'b:R2.8 6.5 18.4 11 2.2|a:O12 12 2.6|i:O6.3 12 1;O17.7 12 1';
export const rupee = 'M6.5 4.5h11M10 4.5a4.4 4.4 0 0 1 0 8.8H6.5l7.3 6.7|a:M6.5 8.9h11';
export const tag = `b:${TAG}|f:O8 8 1.6`;
export const tags = 'b:M3 12V6a1.5 1.5 0 0 1 1.5-1.5h6l7.3 7.3a1.5 1.5 0 0 1 0 2.1l-5.3 5.3a1.5 1.5 0 0 1-2.1 0z|f:O7.3 8.8 1.4|a:M14.3 4.8l6.3 6.3a2.5 2.5 0 0 1 0 3.5l-4.3 4.3';
export const gift = 'b:R4.2 11.5 15.6 9 1.8|R3 7.8 18 3.7 1.2|M12 7.8v12.7|a:M12 7.6C10.9 4.5 7 3.6 7 6c0 1.1 1.5 1.6 5 1.6zM12 7.6c1.1-3.1 5-4 5-1.6 0 1.1-1.5 1.6-5 1.6z';
export const trophy = 'b:M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z|M7.5 5.5H4.2v1.7c0 2 1.5 3.3 3.6 3.5M16.5 5.5h3.3v1.7c0 2-1.5 3.3-3.6 3.5|M12 14v3.5|a:M8.3 20.3h7.4M9.8 17.5h4.4';
export const medal = 'b:O12 15 5.5|M9.2 10.3 6 3.5h4l2 4.3 2-4.3h4l-3.2 6.8|f:M12 11.9l.95 1.95 2.15.3-1.55 1.5.37 2.13L12 16.77l-1.92 1.01.37-2.13-1.55-1.5 2.15-.3z';
export const crown = 'b:M4.3 17.3 3 7.5l5 3.9L12 5l4 6.4 5-3.9-1.3 9.8z|a:M4.8 20.5h14.4';
export const diamond = 'b:M7 4.5h10l4 5.2L12 20 3 9.7z|M3 9.7h18|a:M12 20 8.5 9.7 12 4.5l3.5 5.2z';
export const wrench = 'b:M19.7 7.6a4.7 4.7 0 0 1-6.2 6l-6.3 6.3a2.2 2.2 0 0 1-3.1-3.1l6.3-6.3a4.7 4.7 0 0 1 6-6.2l-2.9 2.9.5 2.8 2.8.5z|a:M15 16l4.3 4.3M17.2 13.8l4 4';
export const hardHat = 'b:M4.3 16a7.7 7.7 0 0 1 15.4 0|M2.8 16h18.4v2.8H2.8z|a:M9.8 12V5.5h4.4V12';
export const key = 'b:O7.8 16 4.2|M10.8 13l8.7-8.7|a:M15.2 8.6l2.8 2.8M18.3 5.5l2.4 2.4';
export const shield = `${SHIELD}|f:M12 7.7l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z`;
export const shieldCheck = `${SHIELD}|a:M8.6 11.8l2.5 2.5 4.5-4.8`;
export const shieldAlert = `${SHIELD}|a:M12 8v4.5|f:O12 15.7 1.1`;
export const lifebuoy = `b:${RING}|O12 12 3.4|a:M6 6l3.6 3.6M14.4 14.4 18 18M18 6l-3.6 3.6M9.6 14.4 6 18`;
export const medkit = 'b:R3.5 7.5 17 12.5 2.5|M8.8 7.5V6a2 2 0 0 1 2-2h2.4a2 2 0 0 1 2 2v1.5|a:M12 10.7v6.2M8.9 13.8h6.2';

// ---- messages and devices ---------------------------------------------------------------------
export const mail = 'b:R3.5 5 17 14 2.5|a:M4.2 7.3l7.8 6 7.8-6';
export const invite = 'b:M6.5 11V5.5A1.5 1.5 0 0 1 8 4h8a1.5 1.5 0 0 1 1.5 1.5V11|M6.5 8.5l-3 2.3V19A1.5 1.5 0 0 0 5 20.5h14a1.5 1.5 0 0 0 1.5-1.5v-8.2l-3-2.3M3.7 11.3 12 16.3l8.3-5|a:M12 12.3c-1.7-1-2.6-1.9-2.6-3a1.4 1.4 0 0 1 2.6-.8 1.4 1.4 0 0 1 2.6.8c0 1.1-.9 2-2.6 3z';
export const send = 'b:M20.7 3.3 3.3 10l6.9 3.8L14 20.7z|a:M20.7 3.3 10.2 13.8';
export const chat = `b:${BUBBLE}|f:O8.2 11.6 1.25;O12 11.6 1.25;O15.8 11.6 1.25`;
export const chatText = `b:${BUBBLE}|a:M8.3 10h7.4M8.3 13.3h4.5`;
export const chats = 'b:M9.7 4c-3.7 0-6.7 2.4-6.7 5.5 0 1.4.6 2.7 1.7 3.7L4 16l3.2-1c.8.2 1.6.3 2.5.3 3.7 0 6.7-2.6 6.7-5.7S13.4 4 9.7 4z|a:M19 9.7c1.3 1 2 2.3 2 3.8 0 1.4-.6 2.6-1.7 3.6l.7 2.9-3.2-1.1c-2.7.6-5.2-.1-6.8-1.7';
export const whatsapp = `b:${BUBBLE}|a:M9.3 8.5c-1 .9-.6 2.7 1.1 4.3s3.6 2 4.5 1l-1.6-1.5-1 .6c-.8-.4-1.3-.9-1.7-1.7l.6-1z`;
export const phoneCall = 'b:M5.8 3.8h2.9l1.5 4.2-2 1.6a11.5 11.5 0 0 0 6.2 6.2l1.6-2 4.2 1.5v2.9a2 2 0 0 1-2.2 2C10.3 19.5 4.5 13.7 3.8 6a2 2 0 0 1 2-2.2z|a:M14.3 4a6.4 6.4 0 0 1 5.7 5.7';
export const megaphone = 'b:M4 10v3.7a1.3 1.3 0 0 0 1.3 1.3H8l8.5 4V4.7L8 8.7H5.3A1.3 1.3 0 0 0 4 10z|M7.8 15l1 4.7h2.5l-.9-3.5|a:M19.5 9.3a4 4 0 0 1 0 5.2';
export const bell = 'b:M6.3 16.7v-5.2a5.7 5.7 0 0 1 11.4 0v5.2l1.5 1.5H4.8z|M12 5.8V3.5|a:M9.8 20.8h4.4';
export const phone = '=up|b{wide:0 0 90}(12 12):R6.5 3 11 18 2.6|a{wide:0 0 90}(12 12):M10.5 17.9h3';
export const laptop = 'b:R5 5 14 10.5 2.2|a:M2.8 18.8h18.4';
export const monitor = 'b:R3.3 4.5 17.4 12 2.3|M12 16.5v3.5|a:M8.3 20.3h7.4';
export const devices = 'b:M12.5 16.5h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2V8|M6.5 19.5h6|a:R14.5 10.5 6 10 1.6|f:O17.5 17.8 .9';
export const globe = `b:${RING}|M3.5 12h17|a:M12 3.5c2.4 2.2 3.7 5.2 3.7 8.5s-1.3 6.3-3.7 8.5c-2.4-2.2-3.7-5.2-3.7-8.5S9.6 5.7 12 3.5z`;
export const language = 'M3 5h9.8M11 5v9.5M7.8 10H11M3.8 7.6c.9-1.2 3.8-1.2 3.8.8 0 1.1-.9 1.6-1.9 1.6 1.3 0 2.3.7 2.3 2 0 2.2-3.3 2.3-4.4.5|a:M12.3 20.5l4.2-9.5 4.2 9.5M13.7 17.4h5.6';
export const mapPin = 'b:M12 20.9s-6.9-5.7-6.9-10.9a6.9 6.9 0 0 1 13.8 0c0 5.2-6.9 10.9-6.9 10.9z|a:O12 10 2.5';
export const navigate = 'b:M20.3 3.7 3.7 10.6l7 2.7 2.7 7z|a:M20.3 3.7 10.7 13.3';
export const gauge = 'M4.8 18.3a8.8 8.8 0 1 1 14.4 0|a:M12 13.5l3.8-4.3|f:O12 13.5 1.6|t:M7.5 13h.01M9.3 9.3h.01';
export const thermometer = 'b:M9.4 13.7V6a2.6 2.6 0 0 1 5.2 0v7.7a4.4 4.4 0 1 1-5.2 0z|f:O12 17.2 2|a:M12 8.5v7';

// ---- learning and play ------------------------------------------------------------------------
export const book = 'b:M5.5 18.3V5.5a2 2 0 0 1 2-2h11v13.3h-11a2 2 0 0 0-2 1.8 1.9 1.9 0 0 0 2 1.9h11v-3.7|a:M9.3 7.5h5.5M9.3 10.7h3.5';
export const bookOpen = 'b:M12 6.3c-2-1.4-4.8-1.8-8.5-1.8v13c3.7 0 6.5.4 8.5 1.8 2-1.4 4.8-1.8 8.5-1.8v-13c-3.7 0-6.5.4-8.5 1.8z|a:M12 6.3v13';
export const library = 'b:R3.5 4 4.3 16.5 1;R7.8 7 4.3 13.5 1|a:M14 6.3l3.7-1 4 14.2-3.7 1z';
export const notebook = 'b:R6 3.5 13.5 17 2.2|M4 7.5h3.7M4 12h3.7M4 16.5h3.7|a:M11 8.5h5M11 12h3.5';
export const notebookPen = 'b:M11 20.5H8a2.2 2.2 0 0 1-2.2-2.2V5.7A2.2 2.2 0 0 1 8 3.5h8.5a2.2 2.2 0 0 1 2.2 2.2v3|M3.8 7.5h3.7M3.8 12h3.7M3.8 16.5h3.7|a:M13.3 20.6l.6-2.9 4.8-4.8a1.6 1.6 0 0 1 2.3 2.3l-4.8 4.8z';
export const calculator = 'b:R5 3 14 18 2.5|a:R8 6 8 3.6 .9|i:O8.8 13.2 1.15;O12 13.2 1.15;O15.2 13.2 1.15;O8.8 17 1.15;O12 17 1.15|f:O15.2 17 1.35';
export const keypad = 'i:O6.5 6 1.5;O12 6 1.5;O17.5 6 1.5;O6.5 12 1.5;O17.5 12 1.5;O6.5 18 1.5;O12 18 1.5;O17.5 18 1.5|f:O12 12 1.9';
export const barChart = 'M3.5 20.5h17|b:R5 12 3.5 8.5 .8;R15.5 9 3.5 11.5 .8|a:R10.25 5 3.5 15.5 .8';
export const pieChart = 'b:M20.3 13.8A8.6 8.6 0 1 1 10.2 3.7v10.1z|a:M13.7 3.5a8.6 8.6 0 0 1 6.8 6.8h-6.8z';
export const mindmap = 'b:O12 12 3.2|M9.7 9.8 7 7.3M14.3 9.8 17 7.3M9.7 14.2 7 16.7M14.3 14.2l2.7 2.5|a:O5.5 5.9 2;O18.5 5.9 2;O5.5 18.1 2;O18.5 18.1 2';
export const matching = 'O5.5 6 2;O5.5 18 2;O18.5 6 2;O18.5 18 2|a:M7.2 7.5l9.6 9M7.2 16.5l9.6-9';
export const joinPaths = 'O6 5.7 2.2;O6 18.3 2.2|M6 7.9v8.2|a:O18 12 2.2;M6 8.5c.3 2.6 3 3.5 9.8 3.5';
export const puzzle = 'b:M4 8.3h4.3a2.3 2.3 0 1 1 4.4 0H17v4.3a2.3 2.3 0 1 1 0 4.4v3.5H4z|f:O10.3 14.4 1.5';
export const dice = 'b:R3.5 3.5 17 17 4.2|f:O12 12 1.55|i:O8 8 1.45;O16 8 1.45;O8 16 1.45;O16 16 1.45';
export const gamepad = 'b:M8 7h8a5 5 0 0 1 4.9 4.1l.8 4.5a2.3 2.3 0 0 1-4.1 1.8L15.8 15H8.2l-1.8 2.4a2.3 2.3 0 0 1-4.1-1.8l.8-4.5A5 5 0 0 1 8 7z|M8.5 9.3v3.5M6.75 11h3.5|f:O14.7 12.2 1.1;O17 9.9 1.1';
export const maze = 'M9.8 3.5H5.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h8.7M14 3.5h4.5a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2|M7.7 7.7h4.5v4.5H7.7v4.3h8.6V7.7|a:M12 1.8v2.9';
export const infinity = 'M12 12c-1.7-2.3-3-3.6-4.9-3.6a3.6 3.6 0 0 0 0 7.2c1.9 0 3.2-1.3 4.9-3.6z|a:M12 12c1.7 2.3 3 3.6 4.9 3.6a3.6 3.6 0 0 0 0-7.2c-1.9 0-3.2 1.3-4.9 3.6z';
export const presentation = 'M3.3 4.3h17.4M12 15.3v2.5M8.3 20.7l3.7-2.9 3.7 2.9|b:M5 4.3v11h14v-11|a:M8.3 11.7l2.6-2.6 2 1.8 2.9-3';
export const rocket = 'b:M12 2.8c3.3 2.5 4.7 5.8 4.7 9.5L15 16.5H9l-1.7-4.2c0-3.7 1.4-7 4.7-9.5z|M7.5 12.3 4.8 15.5v3.2l4-2.2M16.5 12.3l2.7 3.2v3.2l-4-2.2|f:O12 9.5 1.6|a:M12 18.8v2.5';
export const plane = 'b:M20.6 3.4c-1-1-2.8-.7-3.9.4l-3.3 3.3-8.6-2.3-1.5 1.5 6.9 4-3.4 3.4-2.6-.4-1 1 3.7 2.1 2.1 3.7 1-1-.4-2.6 3.4-3.4 4 6.9 1.5-1.5-2.3-8.6 3.3-3.3c1.1-1.1 1.4-2.9 1.1-3.2z';
export const boat = 'b:M3 15.7h18l-2.2 4a1.7 1.7 0 0 1-1.5.9H6.7a1.7 1.7 0 0 1-1.5-.9z|M12 15.7V3.5|a:M12 4.5l6.3 8.2H12|M12 7.5l-4.7 5.2H12';
export const car = 'b:M3.8 17v-4.3l1.9-5A2.3 2.3 0 0 1 7.9 6.2h8.2a2.3 2.3 0 0 1 2.2 1.5l1.9 5V17a.8.8 0 0 1-.8.8H4.6a.8.8 0 0 1-.8-.8z|M4 12.3h16M6 17.8v2M18 17.8v2|f:O7.5 15 1.15;O16.5 15 1.15';
export const train = 'b:R5.5 3 13 14 3.5|M5.5 10.3h13|f:O9 13.7 1.15;O15 13.7 1.15|a:M8.5 17l-2.2 3.8M15.5 17l2.2 3.8';
