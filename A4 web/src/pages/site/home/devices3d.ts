/**
 * A phone and a laptop as real 3D objects (Three.js) with the app's and the Studio's own screenshots on their screens.
 * A `Pose` says where each device is and where the camera looks from; scroll and step timelines only change numbers in it.
 */
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, DirectionalLight, ExtrudeGeometry, Group, ImageBitmapLoader, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial,
  NeutralToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderMaterial, Shape, ShapeGeometry, SRGBColorSpace, Texture, WebGLRenderer, type Material,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface Pose {
  /** Camera: angle around, angle above (degrees), distance, and the point it looks at. */
  az: number; el: number; dist: number; tx: number; ty: number; tz: number;
  /** Laptop: position, turn, and how far the lid is open (degrees). */
  lx: number; ly: number; lz: number; lr: number; lid: number;
  /** Phone: position, tilt back, turn, lean. */
  px: number; py: number; pz: number; prx: number; pry: number; prz: number;
}

const RAD = Math.PI / 180;

function rounded(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** A plate with rounded corners and softened edges, centred, facing +z. */
function slab(w: number, h: number, r: number, depth: number, bevel: number, detail = 14) {
  const g = new ExtrudeGeometry(rounded(w - bevel * 2, h - bevel * 2, Math.max(0.001, r - bevel)), { depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: detail });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}

/** A flat rounded face whose picture fills it edge to edge. */
function face(w: number, h: number, r: number) {
  const g = new ShapeGeometry(rounded(w, h, r), 16);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

/** Two screens in one: `mixAt` 0..1 feeds the next one in from the top, like paper. */
function screenMaterial() {
  return new ShaderMaterial({
    uniforms: { a: { value: null }, b: { value: null }, mixAt: { value: 0 }, ready: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D a; uniform sampler2D b; uniform float mixAt; uniform float ready; varying vec2 vUv;
      void main(){
        float down = 1.0 - vUv.y;
        vec3 old = texture2D(a, vUv).rgb;
        vec3 next = texture2D(b, vec2(vUv.x, vUv.y - (1.0 - mixAt) * 0.16)).rgb;
        float on = mixAt <= 0.0 ? 0.0 : 1.0 - smoothstep(mixAt - 0.002, mixAt + 0.002, down);
        float shade = 1.0 - 0.35 * smoothstep(0.09, 0.0, down - mixAt) * step(mixAt, down) * step(0.001, mixAt) * step(mixAt, 0.999);
        gl_FragColor = vec4(mix(old * shade, next, on) * ready, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export interface Devices {
  pose: Pose;
  /** Which screen each device shows; a fraction is part way to the next one. */
  shown: { laptop: number; phone: number };
  screens(kind: 'laptop' | 'phone', urls: string[]): void;
  resize(width: number, height: number): void;
  pointer(x: number, y: number): void;
  /** Prepares the materials in the background, so the first picture does not hold up scrolling. */
  warm(): Promise<unknown>;
  render(dt: number): void;
  dispose(): void;
}

export function createDevices(canvas: HTMLCanvasElement, start: Pose, parts: { laptop?: boolean; phone?: boolean }): Devices {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.03);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.75;
  const sun = new DirectionalLight(0xffffff, 1.5);
  sun.position.set(-3, 5, 4);
  const rim = new DirectionalLight(0xffffff, 1.1);
  rim.position.set(4, 2, -4);
  scene.add(sun, rim);
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const pose = { ...start };
  const shown = { laptop: 0, phone: 0 };
  const maps: Record<'laptop' | 'phone', Texture[]> = { laptop: [], phone: [] };
  const metals: Material[] = [];
  const keep = <T extends Material>(m: T) => (metals.push(m), m);

  const glass = keep(new MeshPhysicalMaterial({ color: 0x050606, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 }));
  const dark = keep(new MeshStandardMaterial({ color: 0x0c0d0d, roughness: 0.7 }));

  /* ---- phone: 0.77 x 1.62 */
  const phone = new Group();
  const phoneScreen = keep(screenMaterial());
  if (parts.phone) {
    const titanium = keep(new MeshStandardMaterial({ color: 0x8d908e, metalness: 1, roughness: 0.3 }));
    const back = keep(new MeshPhysicalMaterial({ color: 0x232725, metalness: 0.2, roughness: 0.42, clearcoat: 0.4 }));
    phone.add(new Mesh(slab(0.77, 1.62, 0.118, 0.086, 0.017, 24), titanium));
    const front = new Mesh(face(0.752, 1.602, 0.11), glass);
    front.position.z = 0.0434;
    const screen = new Mesh(face(0.722, 1.564, 0.094), phoneScreen);
    screen.position.z = 0.0442;
    const hole = new Mesh(new CircleGeometry(0.0155, 28), dark);
    hole.position.set(0, 0.742, 0.0448);
    const rear = new Mesh(face(0.75, 1.6, 0.11), back);
    rear.rotation.y = Math.PI;
    rear.position.z = -0.0434;
    phone.add(front, screen, hole, rear);
    // Side keys and the camera island on the back.
    [[0.3, 0.2], [0.02, 0.12]].forEach(([y, h]) => {
      const key = new Mesh(slab(0.026, h, 0.008, 0.024, 0.004, 4), titanium);
      key.position.set(0.385, y, 0);
      phone.add(key);
    });
    const island = new Mesh(slab(0.3, 0.3, 0.085, 0.03, 0.009), back);
    island.position.set(0.19, 0.6, -0.052);
    phone.add(island);
    [[0.12, 0.67], [0.26, 0.67], [0.12, 0.53]].forEach(([x, y]) => {
      const lens = new Mesh(slab(0.1, 0.1, 0.05, 0.026, 0.006), glass);
      lens.position.set(x, y, -0.072);
      phone.add(lens);
    });
    scene.add(phone);
  }

  /* ---- laptop: 3.12 wide, hinge at the origin, keyboard towards +z */
  const laptop = new Group();
  const lid = new Group();
  const laptopScreen = keep(screenMaterial());
  let shade: Mesh | undefined;
  if (parts.laptop) {
    const alu = keep(new MeshStandardMaterial({ color: 0xaeb3b1, metalness: 1, roughness: 0.36 }));
    const base = new Mesh(slab(3.12, 2.12, 0.13, 0.082, 0.022, 20), alu);
    base.rotation.x = -Math.PI / 2;
    base.position.set(0, 0, 1.06);
    const well = new Mesh(face(2.76, 0.98, 0.05), dark);
    well.rotation.x = -Math.PI / 2;
    well.position.set(0, 0.0417, 0.66);
    const pad = new Mesh(face(1.12, 0.66, 0.045), keep(new MeshStandardMaterial({ color: 0x9da2a0, metalness: 0.9, roughness: 0.28 })));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, 0.0418, 1.62);
    laptop.add(base, well, pad);

    // The keyboard: every row fills the same width, with wider keys at the ends, like a real one.
    const rows = [Array(14).fill(1), [...Array(13).fill(1), 1.6], [1.6, ...Array(13).fill(1)], [1.9, ...Array(11).fill(1), 1.9], [2.4, ...Array(10).fill(1), 2.4], [1, 1, 1, 1.3, 5.4, 1.3, 1, 1, 1, 1]] as number[][];
    const all = rows.flat().length;
    const keys = new InstancedMesh(slab(1, 1, 0.12, 0.018, 0.004, 4), keep(new MeshStandardMaterial({ color: 0x1c1f1e, roughness: 0.62 })), all);
    const m = new Matrix4();
    const lay = new Matrix4().makeRotationX(-Math.PI / 2);
    let n = 0;
    rows.forEach((row, r) => {
      const gap = 0.022;
      const unit = (2.7 - gap * (row.length - 1)) / row.reduce((a, b) => a + b, 0);
      const deep = r === 0 ? 0.1 : 0.14;
      const z = r === 0 ? 0.235 : 0.235 + 0.142 + (r - 1) * 0.162;
      let x = -1.35;
      row.forEach((k) => {
        const w = unit * k;
        m.makeScale(w, deep, 1).premultiply(lay).setPosition(x + w / 2, 0.05, z);
        keys.setMatrixAt(n++, m);
        x += w + gap;
      });
    });
    laptop.add(keys);

    const shell = new Mesh(slab(3.12, 2.08, 0.13, 0.046, 0.014, 20), alu);
    shell.position.set(0, 1.04, -0.023);
    const bezel = new Mesh(face(3.07, 2.03, 0.11), glass);
    bezel.position.set(0, 1.04, 0.0006);
    const screen = new Mesh(face(2.94, 1.8375, 0.035), laptopScreen);
    screen.position.set(0, 1.075, 0.0022);
    const cam = new Mesh(new CircleGeometry(0.012, 20), dark);
    cam.position.set(0, 2.018, 0.002);
    lid.add(shell, bezel, screen, cam);
    lid.position.set(0, 0.052, 0.02);
    const hinge = new Mesh(new BoxGeometry(2.3, 0.05, 0.05), dark);
    hinge.position.set(0, 0.035, 0.01);
    laptop.add(lid, hinge);

    // A soft shadow on the desk.
    const s = document.createElement('canvas');
    s.width = s.height = 256;
    const c = s.getContext('2d')!;
    const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,.5)');
    g.addColorStop(0.55, 'rgba(0,0,0,.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    shade = new Mesh(new PlaneGeometry(5, 3.9), keep(new MeshBasicMaterial({ map: new CanvasTexture(s), transparent: true, depthWrite: false, color: new Color(0x000000) })));
    shade.rotation.x = -Math.PI / 2;
    shade.position.set(0, -0.07, 1.05);
    laptop.add(shade);
    scene.add(laptop);
  }

  const bitmaps = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY' });
  let uploads = Promise.resolve();
  let gone = false;
  const aim = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  let tall = 1;

  function show(material: ShaderMaterial, list: Texture[], at: number) {
    if (!list.length) return;
    const i = Math.min(list.length - 1, Math.max(0, Math.floor(at)));
    material.uniforms.a.value = list[i];
    material.uniforms.b.value = list[Math.min(list.length - 1, i + 1)];
    material.uniforms.mixAt.value = Math.min(1, at - i);
    material.uniforms.ready.value = list[i].image ? 1 : 0;
  }

  return {
    pose,
    shown,
    screens(kind, urls) {
      const old = maps[kind];
      maps[kind] = urls.map((url) => {
        const t = new Texture();
        // Decoded away from the main thread, then handed to the graphics card one picture per frame.
        bitmaps.load(url, (bitmap) => {
          t.image = bitmap;
          t.flipY = false;
          t.needsUpdate = true;
          uploads = uploads.then(() => new Promise<void>((next) => requestAnimationFrame(() => {
            if (!gone) renderer.initTexture(t);
            next();
          })));
        });
        t.colorSpace = SRGBColorSpace;
        t.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return t;
      });
      old.forEach((t) => t.dispose());
    },
    resize(width, height) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      // A narrow stage steps back so the same view still fits.
      tall = Math.max(1, 1.42 / camera.aspect);
      camera.updateProjectionMatrix();
    },
    warm: () => renderer.compileAsync(scene, camera),
    pointer(x, y) {
      aim.x = x;
      aim.y = y;
    },
    render(dt) {
      now.x += (aim.x - now.x) * Math.min(1, dt * 3.5);
      now.y += (aim.y - now.y) * Math.min(1, dt * 3.5);
      const p = pose;
      const az = (p.az + now.x * 3.5) * RAD;
      const el = (p.el + now.y * 2) * RAD;
      const d = p.dist * tall;
      camera.position.set(p.tx + d * Math.sin(az) * Math.cos(el), p.ty + d * Math.sin(el), p.tz + d * Math.cos(az) * Math.cos(el));
      camera.lookAt(p.tx, p.ty, p.tz);
      laptop.position.set(p.lx, p.ly, p.lz);
      laptop.rotation.y = p.lr * RAD;
      lid.rotation.x = (90 - p.lid) * RAD;
      phone.position.set(p.px, p.py, p.pz);
      phone.rotation.set(p.prx * RAD, p.pry * RAD, p.prz * RAD, 'YXZ');
      show(laptopScreen, maps.laptop, shown.laptop);
      show(phoneScreen, maps.phone, shown.phone);
      renderer.render(scene, camera);
    },
    dispose() {
      gone = true;
      scene.traverse((o) => o instanceof Mesh && o.geometry.dispose());
      metals.forEach((x) => x.dispose());
      [...maps.laptop, ...maps.phone].forEach((t) => t.dispose());
      room.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
