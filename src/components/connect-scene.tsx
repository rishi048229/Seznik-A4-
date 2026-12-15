import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentType, type Ref, type RefObject } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { WebView as WebViewBase, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

import { BluetoothRadar, type RadarBlip, type RadarState } from '@/components/bluetooth-radar';
import { Motion } from '@/constants/motion';
import { THREE_SOURCE } from '@/lib/three-source';
import { useUiPrefs } from '@/lib/ui-prefs';
import { themedStyles } from '@/constants/theme';

type WebViewHandle = { injectJavaScript: (script: string) => void };

// Same typing as app/browser.tsx: the package's class typings resolve every prop to never here.
const WebView = WebViewBase as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle | null> }>;

/** The states the 3D page understands. */
type SceneState = 'idle' | 'searching' | 'found' | 'connecting' | 'connected' | 'error';

const SCENE_STATE: Record<RadarState, SceneState> = {
  idle: 'idle',
  searching: 'searching',
  found: 'found',
  connecting: 'connecting',
  connected: 'connected',
  failed: 'error',
  timeout: 'idle',
};

/*
 * The page's own script. Plain JS inside String.raw: no backticks and no dollar-brace in here.
 * RN drives it with window.setScene({ state, count, still }) and window.setPaused(bool);
 * it answers 'ready' after its first frame, or 'nowebgl' if three.js or WebGL is unavailable.
 */
const SCENE_SCRIPT = String.raw`
const post = (m) => { try { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(m); else (window.__posted = window.__posted || []).push(m); } catch (e) {} };
try {
  const url = URL.createObjectURL(new Blob([window.__THREE_SRC], { type: 'text/javascript' }));
  const THREE = await import(url);
  URL.revokeObjectURL(url);
  window.__THREE_SRC = null;
  start(THREE);
} catch (e) {
  post('nowebgl');
}

function start(THREE) {
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;
  canvas.addEventListener('webglcontextlost', () => post('nowebgl'));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const LOOK = new THREE.Vector3(0, 0.62, 0);

  const GREEN = new THREE.Color('#00B451');
  const DEEP = new THREE.Color('#00843B');
  const MINT = new THREE.Color('#C3EDD4');
  const BLOOM = new THREE.Color('#9EE6BD');
  const PEACH = new THREE.Color('#FFB7A4');
  const IDLE_LED = new THREE.Color('#B9D9C6');

  // Light: soft sky, a gentle key from the upper right, a mint fill.
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8efe2, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.7);
  key.position.set(3, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe5f7ed, 0.6);
  fill.position.set(-5, 2, 3);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  function radial(stops, size) {
    const c = document.createElement('canvas');
    c.width = c.height = size || 128;
    const g = c.getContext('2d');
    const h = c.width / 2;
    const gr = g.createRadialGradient(h, h, 0, h, h, h);
    stops.forEach((s) => gr.addColorStop(s[0], s[1]));
    g.fillStyle = gr;
    g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const dotTex = radial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']], 64);
  const glowTex = radial([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.55)'], [0.65, 'rgba(255,255,255,0.14)'], [1, 'rgba(255,255,255,0)']], 256);

  function rounded(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function slab(w, d, r, height, bevel) {
    const g = new THREE.ExtrudeGeometry(rounded(w, d, r), {
      depth: height, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 14,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, bevel, 0);
    return g;
  }

  // Glow behind everything.
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, color: MINT.clone(), transparent: true, opacity: 0.5, depthWrite: false });
  const glow = new THREE.Sprite(glowMat);
  glow.position.set(0, 0.55, -1.6);
  glow.renderOrder = -2;
  scene.add(glow);
  const bloomMat = new THREE.SpriteMaterial({ map: glowTex, color: BLOOM.clone(), transparent: true, opacity: 0, depthWrite: false });
  const bloom = new THREE.Sprite(bloomMat);
  bloom.position.set(0, 0.55, -0.4);
  bloom.renderOrder = -1;
  scene.add(bloom);

  // Ground: a soft contact shadow and the ripple rings.
  const GROUND = -0.32;
  const shadowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x0b4a26, transparent: true, opacity: 0.2, depthWrite: false });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = GROUND;
  scene.add(shadow);

  const ringGeo = new THREE.RingGeometry(0.975, 1, 128);
  ringGeo.rotateX(-Math.PI / 2);
  const rings = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.position.y = GROUND + 0.002 * (i + 1);
    m.userData.offset = i / 3;
    scene.add(m);
    return m;
  });

  // The printer.
  const printer = new THREE.Group();
  scene.add(printer);
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f8f7, roughness: 0.42, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.35, emissive: PEACH.clone(), emissiveIntensity: 0 });
  const body = new THREE.Mesh(slab(2.1, 1.05, 0.3, 0.36, 0.14), bodyMat);
  printer.add(body);
  const TOP = 0.64;

  const lidMat = new THREE.MeshPhysicalMaterial({ color: GREEN, roughness: 0.48, clearcoat: 0.4, clearcoatRoughness: 0.4 });
  const lid = new THREE.Mesh(slab(1.86, 0.62, 0.2, 0.02, 0.025), lidMat);
  lid.position.set(0, TOP - 0.01, 0.2);
  printer.add(lid);

  const SLOT_Z = -0.36;
  const slot = new THREE.Mesh(slab(1.64, 0.07, 0.035, 0.005, 0.008), new THREE.MeshStandardMaterial({ color: 0x1f3a2a, roughness: 0.8 }));
  slot.position.set(0, TOP - 0.008, SLOT_Z);
  printer.add(slot);

  const button = new THREE.Mesh(slab(0.16, 0.16, 0.08, 0.01, 0.02), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }));
  button.position.set(0.7, TOP + 0.03, 0.22);
  printer.add(button);
  const ledMat = new THREE.MeshBasicMaterial({ color: IDLE_LED.clone() });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 12), ledMat);
  led.position.set(0.78, 0.36, 0.672);
  printer.add(led);
  const ledHaloMat = new THREE.SpriteMaterial({ map: dotTex, color: IDLE_LED.clone(), transparent: true, opacity: 0.6, depthWrite: false, depthTest: false });
  const ledHalo = new THREE.Sprite(ledHaloMat);
  ledHalo.scale.setScalar(0.28);
  ledHalo.position.copy(led.position);
  ledHalo.renderOrder = 5;
  printer.add(ledHalo);

  // Paper with a printed look; clipped at the slot so it slides out of the printer.
  const pc = document.createElement('canvas');
  pc.width = 256;
  pc.height = 340;
  const pg = pc.getContext('2d');
  pg.fillStyle = '#ffffff';
  pg.fillRect(0, 0, 256, 340);
  pg.fillStyle = '#00B451';
  pg.fillRect(28, 28, 26, 26);
  pg.fillStyle = '#cfd8d3';
  pg.fillRect(64, 32, 110, 8);
  pg.fillRect(64, 46, 70, 6);
  pg.fillStyle = '#E5F7ED';
  pg.fillRect(28, 72, 200, 54);
  pg.fillStyle = '#9EE6BD';
  pg.fillRect(40, 84, 80, 8);
  pg.fillStyle = '#d9e0dc';
  [144, 160, 176, 192, 214, 230, 246, 262, 284, 300].forEach((y, i) => pg.fillRect(28, y, i % 4 === 3 ? 120 : 200, 6));
  const paperTex = new THREE.CanvasTexture(pc);
  paperTex.colorSpace = THREE.SRGBColorSpace;
  const clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const PAPER_H = 1.9;
  const paperGeo = new THREE.PlaneGeometry(1.36, PAPER_H);
  paperGeo.translate(0, PAPER_H / 2, 0);
  const paperMat = new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.9, side: THREE.DoubleSide, clippingPlanes: [clip] });
  const paper = new THREE.Mesh(paperGeo, paperMat);
  const paperPivot = new THREE.Group();
  paperPivot.position.set(0, TOP, SLOT_Z);
  paperPivot.rotation.x = -0.2;
  paperPivot.add(paper);
  printer.add(paperPivot);

  // Orbs: one per printer found, orbiting gently.
  const orbs = [];
  for (let i = 0; i < 6; i += 1) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshStandardMaterial({ color: GREEN, emissive: GREEN, emissiveIntensity: 0.5, roughness: 0.35 }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: MINT, transparent: true, opacity: 0.9, depthWrite: false }));
    halo.scale.setScalar(0.8);
    g.add(halo);
    g.add(core);
    g.scale.setScalar(0.001);
    g.visible = false;
    g.userData = { vis: 0, angle: (i / 6) * Math.PI * 2, seed: i * 1.7 };
    scene.add(g);
    orbs.push(g);
  }

  // Dust: slow, sparse, brand-tinted.
  const DUST = 110;
  const pos = new Float32Array(DUST * 3);
  const col = new Float32Array(DUST * 3);
  const seeds = new Float32Array(DUST);
  const palette = [GREEN, MINT, DEEP, PEACH, MINT];
  for (let i = 0; i < DUST; i += 1) {
    pos[i * 3] = (Math.random() - 0.5) * 7;
    pos[i * 3 + 1] = GROUND + Math.random() * 3.2;
    pos[i * 3 + 2] = -2.6 + Math.random() * 3.8;
    const c = palette[i % palette.length];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    seeds[i] = Math.random() * 100;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.085, map: dotTex, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true });
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  // State targets; the live values ease toward them every frame.
  const TARGET = {
    idle:       { ring: 0.35, period: 4.2, glow: 0.42, glowSize: 4.6, glowCol: MINT,  led: IDLE_LED, ledPulse: 0,   orbs: 0, orbit: 0.18, paper: 0, tint: 0 },
    searching:  { ring: 1,    period: 3.0, glow: 0.55, glowSize: 5.0, glowCol: MINT,  led: GREEN,    ledPulse: 1,   orbs: 0, orbit: 0.18, paper: 0, tint: 0 },
    found:      { ring: 0.5,  period: 3.6, glow: 0.6,  glowSize: 5.1, glowCol: MINT,  led: GREEN,    ledPulse: 0.5, orbs: 1, orbit: 0.2,  paper: 0, tint: 0 },
    connecting: { ring: 0.75, period: 2.2, glow: 0.65, glowSize: 5.2, glowCol: MINT,  led: GREEN,    ledPulse: 1,   orbs: 1, orbit: 0.5,  paper: 0, tint: 0 },
    connected:  { ring: 0,    period: 4.0, glow: 0.95, glowSize: 6.2, glowCol: BLOOM, led: GREEN,    ledPulse: 0,   orbs: 0, orbit: 0.18, paper: 1, tint: 0 },
    error:      { ring: 0,    period: 4.0, glow: 0.55, glowSize: 5.0, glowCol: PEACH, led: PEACH,    ledPulse: 0,   orbs: 0, orbit: 0.12, paper: 0, tint: 1 },
  };
  let want = { state: 'idle', count: 0, still: false };
  const cur = { ring: 0, glow: 0, glowSize: 4.6, glowCol: MINT.clone(), led: IDLE_LED.clone(), ledPulse: 0, orbit: 0.18, tint: 0 };
  let paperLin = 0;
  let bloomT = 99;
  let ringPhase = 0;
  let orbitAngle = 0;
  let time = 0;

  function apply(next, snap) {
    const prev = want.state;
    want = { state: TARGET[next.state] ? next.state : 'idle', count: Math.max(0, Number(next.count) || 0), still: Boolean(next.still) };
    if (want.state === 'connected' && prev !== 'connected' && !snap) bloomT = 0;
    if (snap) {
      const t = TARGET[want.state];
      cur.ring = t.ring; cur.glow = t.glow; cur.glowSize = t.glowSize; cur.glowCol.copy(t.glowCol); cur.led.copy(t.led);
      cur.ledPulse = t.ledPulse; cur.orbit = t.orbit; cur.tint = t.tint; paperLin = t.paper;
    }
  }
  apply(window.__scene || want, true);
  window.setScene = (next) => apply(next || {}, false);

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  function resize() {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const dist = 6.3 * Math.max(1, 1.15 / camera.aspect);
    camera.position.set(0, 2.2 * (dist / 6.3) + 0.35, dist);
    camera.lookAt(LOOK);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function frame(dt) {
    const t = TARGET[want.state];
    const motion = want.still ? 0 : 1;
    time += dt * motion;
    const k = 1 - Math.exp(-dt * 2.6);
    cur.ring += (t.ring - cur.ring) * k;
    cur.glow += (t.glow - cur.glow) * k;
    cur.glowSize += (t.glowSize - cur.glowSize) * k;
    cur.glowCol.lerp(t.glowCol, k);
    cur.led.lerp(t.led, k);
    cur.ledPulse += (t.ledPulse - cur.ledPulse) * k;
    cur.orbit += (t.orbit - cur.orbit) * k;
    cur.tint += (t.tint - cur.tint) * k;

    // Printer: slow bob and sway.
    const bob = Math.sin(time * 0.9) * 0.07;
    printer.position.y = bob;
    printer.rotation.y = -0.38 + Math.sin(time * 0.35) * 0.12;
    printer.rotation.x = Math.sin(time * 0.6) * 0.015;
    shadow.scale.setScalar(1 - bob * 0.9);
    shadowMat.opacity = 0.2 - bob * 0.5;
    bodyMat.emissiveIntensity = cur.tint * 0.1;

    // Paper.
    paperLin = Math.min(1, Math.max(0, paperLin + (t.paper ? 1 : -1.4) * dt / 1.7));
    const p = easeInOut(paperLin);
    paper.position.y = -PAPER_H - 0.02 + p * 1.12;
    clip.constant = -(printer.position.y + TOP - 0.005);

    // LED.
    const pulse = cur.ledPulse * (0.5 + 0.5 * Math.sin(time * 3.2));
    ledMat.color.copy(cur.led);
    ledHaloMat.color.copy(cur.led);
    ledHaloMat.opacity = 0.45 + 0.4 * (1 - pulse);
    ledHalo.scale.setScalar(0.24 + 0.1 * (1 - pulse));

    // Glow and the one-shot bloom on connect.
    glowMat.color.copy(cur.glowCol);
    glowMat.opacity = cur.glow * (0.92 + 0.08 * Math.sin(time * 0.8));
    glow.scale.setScalar(cur.glowSize);
    bloomT += dt;
    const b = Math.min(1, bloomT / 2.2);
    bloom.scale.setScalar(1.5 + easeOut(b) * 6);
    bloomMat.opacity = b < 1 ? 0.6 * Math.pow(1 - b, 1.4) * Math.min(1, bloomT / 0.25) : 0;

    // Ripples: eased out, fading as they grow.
    ringPhase += (dt * motion) / t.period;
    rings.forEach((ring) => {
      const ph = want.still ? ring.userData.offset * 0.8 + 0.1 : (ringPhase + ring.userData.offset) % 1;
      const e = easeOut(ph);
      ring.scale.setScalar(1.3 + e * 1.4);
      const fadeIn = Math.min(1, ph / 0.08);
      ring.material.opacity = cur.ring * 0.42 * Math.pow(1 - ph, 1.5) * fadeIn;
      ring.visible = ring.material.opacity > 0.004;
    });

    // Orbs.
    const n = Math.min(6, want.count);
    orbitAngle += dt * motion * cur.orbit;
    orbs.forEach((o, i) => {
      const d = o.userData;
      const on = t.orbs && i < n ? 1 : 0;
      d.vis += (on - d.vis) * (1 - Math.exp(-dt * 3));
      const goal = n > 0 ? (i / Math.max(n, 1)) * Math.PI * 2 : d.angle;
      d.angle += (goal - d.angle) * (1 - Math.exp(-dt * 2));
      const a = d.angle + orbitAngle;
      const r = want.state === 'connecting' ? 1.45 : 1.6;
      d.r = d.r === undefined ? r : d.r + (r - d.r) * k;
      o.position.set(Math.cos(a) * d.r, 0.95 + Math.sin(time * 1.1 + d.seed) * 0.12, Math.sin(a) * d.r * 0.7 - 0.1);
      const s = Math.max(0.001, easeOut(d.vis));
      o.scale.setScalar(s);
      o.visible = d.vis > 0.01;
    });

    // Dust drifts up and sways.
    const arr = dustGeo.attributes.position.array;
    for (let i = 0; i < DUST; i += 1) {
      arr[i * 3 + 1] += dt * motion * (0.05 + (seeds[i] % 1) * 0.05);
      arr[i * 3] += Math.sin(time * 0.3 + seeds[i]) * dt * motion * 0.03;
      if (arr[i * 3 + 1] > GROUND + 3.3) arr[i * 3 + 1] = GROUND - 0.1;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = 0.5;

    renderer.render(scene, camera);
  }

  let running = !window.__paused;
  let last = performance.now();
  let first = true;
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    frame(dt);
    if (first) {
      first = false;
      post('ready');
    }
    requestAnimationFrame(loop);
  }
  window.setPaused = (paused) => {
    if (paused) {
      running = false;
    } else if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(loop);
    }
  };
  document.addEventListener('visibilitychange', () => window.setPaused(document.hidden));
  frame(0);
  if (running) {
    requestAnimationFrame(loop);
  } else {
    first = false;
    post('ready');
  }
}
`;

const SCENE_HEAD = String.raw`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;height:100%;background:transparent;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}canvas{display:block;width:100%;height:100%}</style>`;

/** Built once per app run: three.js (~570 KB) is inlined so the scene works offline. */
let source: { html: string; baseUrl: string } | null = null;

function sceneSource() {
  if (!source) {
    const three = JSON.stringify(THREE_SOURCE).replace(/<\//g, '<\\/');
    const html =
      `${SCENE_HEAD}<script>window.__scene={state:'idle',count:0};window.setScene=function(s){window.__scene=s};` +
      `window.setPaused=function(p){window.__paused=p};window.__THREE_SRC=${three};</script></head>` +
      `<body><canvas id="c"></canvas><script type="module">${SCENE_SCRIPT}</script></body></html>`;
    source = { html, baseUrl: 'https://scene.local/' };
  }
  return source;
}

function inject(ref: RefObject<WebViewHandle | null>, js: string) {
  ref.current?.injectJavaScript(`${js};true;`);
}

type Props = {
  state: RadarState;
  blips: RadarBlip[];
  onBlip: (id: string) => void;
  height: number;
};

/**
 * The connect page hero: a calm three.js printer scene in a WebView. The SVG radar stands in
 * until the page says it is ready, and stays if WebGL is unavailable.
 */
export function ConnectScene({ state, blips, onBlip, height }: Props) {
  const { reduceMotion } = useUiPrefs();
  const view = useRef<WebViewHandle>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'failed'>('loading');
  const shown = useSharedValue(0);
  const payload = JSON.stringify({ state: SCENE_STATE[state], count: blips.length, still: reduceMotion });

  useEffect(() => {
    if (phase === 'ready') inject(view, `window.setScene(${payload})`);
  }, [payload, phase]);

  useEffect(() => {
    shown.set(withTiming(phase === 'ready' ? 1 : 0, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [phase, shown]);

  useFocusEffect(
    useCallback(() => {
      inject(view, 'window.setPaused(false)');
      return () => inject(view, 'window.setPaused(true)');
    }, [])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => inject(view, `window.setPaused(${next !== 'active'})`));
    return () => subscription.remove();
  }, []);

  const sceneStyle = useAnimatedStyle(() => ({ opacity: shown.get() }));

  function onMessage(event: WebViewMessageEvent) {
    const message = event.nativeEvent.data;
    if (message === 'ready') setPhase('ready');
    else if (message === 'nowebgl') setPhase('failed');
  }

  return (
    <View
      style={[styles.hero, { height }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel="Printer connection animation">
      {phase !== 'failed' ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sceneStyle]} importantForAccessibility="no-hide-descendants">
          <WebView
            ref={view}
            source={sceneSource()}
            originWhitelist={['*']}
            javaScriptEnabled
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            androidLayerType="hardware"
            setSupportMultipleWindows={false}
            showsHorizontalScrollIndicator={false}
            showsVerticalScrollIndicator={false}
            onMessage={onMessage}
            onError={() => setPhase('failed')}
            onRenderProcessGone={() => setPhase('failed')}
            style={styles.web}
            containerStyle={styles.web}
          />
        </Animated.View>
      ) : null}
      {phase !== 'ready' ? (
        <Animated.View exiting={FadeOut.duration(Motion.exitMs)} style={styles.fallback}>
          <BluetoothRadar
            state={state}
            blips={state === 'connected' ? [] : blips}
            onBlip={onBlip}
            size={Math.min(260, height - 16)}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  hero: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  web: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  fallback: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
);
