/**
 * The hero's sheet of paper in 3D (Three.js). One CSS pixel is one unit at the printer's slot, so the sheet always lines
 * up with the product photo under the canvas. The sheet leaves the slot forwards, then bends down under its own weight.
 */
import { AmbientLight, BufferAttribute, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, WebGLRenderer } from 'three';

const ROWS = 90;
const COLS = 14;
const RATIO = 1.414;

interface Sheet { group: Group; mesh: Mesh<PlaneGeometry, MeshStandardMaterial>; feed: number; fall: number }

export interface PaperScene {
  resize(width: number, height: number, slotWidth: number): void;
  /** Shows a new page: the one on show drops away and the new one feeds out. */
  print(texture: HTMLCanvasElement): void;
  /** 0..1 from the scroll position: the rest of the page comes out, then it lets go. */
  scroll(progress: number): void;
  pointer(x: number, y: number): void;
  render(seconds: number, dt: number): void;
  busy(): boolean;
  dispose(): void;
}

export function createPaperScene(canvas: HTMLCanvasElement): PaperScene {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 10, 6000);
  scene.add(new AmbientLight(0xffffff, 1.75));
  const key = new DirectionalLight(0xffffff, 1.9);
  key.position.set(-0.5, 0.9, 1);
  scene.add(key);

  const sheets: Sheet[] = [];
  let slot = 500;
  let height = 800;
  let progress = 0;
  let sway = 0;
  const aim = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };

  function bend(sheet: Sheet, seconds: number) {
    const length = slot * RATIO;
    const out = sheet.feed * length;
    const position = sheet.mesh.geometry.attributes.position as BufferAttribute;
    const colour = sheet.mesh.geometry.attributes.color as BufferAttribute;
    // The path from the slot, summed in small steps: y and z for each distance s.
    const steps = 120;
    const ys = new Float32Array(steps + 1);
    const zs = new Float32Array(steps + 1);
    const ds = length / steps;
    for (let i = 1; i <= steps; i++) {
      const u = (i - 0.5) / steps;
      const flutter = Math.sin(seconds * 1.5 - u * 3.4) * 0.05 * u + sway * u * 0.5 + now.y * 0.12 * u;
      const angle = 1.16 * (1 - Math.exp(-u * 3.4)) - Math.max(0, u - 0.72) * 1.3 + flutter;
      const forward = Math.cos(angle) * ds;
      const down = Math.sin(angle) * ds;
      // The photo looks down on the printer by about 30 degrees.
      ys[i] = ys[i - 1] - forward * 0.5 - down * 0.87;
      zs[i] = zs[i - 1] + forward * 0.87 - down * 0.5;
    }
    for (let r = 0; r <= ROWS; r++) {
      // Row 0 is the top of the page, the last part to leave the printer.
      const s = out - length * (1 - r / ROWS);
      const at = Math.min(steps, Math.max(0, s / ds));
      const i = Math.floor(at);
      const f = at - i;
      const j = Math.min(steps, i + 1);
      const y = s < 0 ? -s : ys[i] + (ys[j] - ys[i]) * f;
      const z = s < 0 ? 0 : zs[i] + (zs[j] - zs[i]) * f;
      const u = Math.max(0, s / length);
      const shade = 0.52 + 0.48 * Math.min(1, u / 0.09);
      for (let c = 0; c <= COLS; c++) {
        const n = r * (COLS + 1) + c;
        const across = c / COLS - 0.5;
        const twist = across * u * u * (now.x * 70 + Math.sin(seconds * 0.9) * 14) * (slot / 500);
        // Thermal paper keeps a little of the roll's curl across the sheet.
        const cup = across * across * 46 * u * (slot / 500);
        position.setXYZ(n, across * slot + now.x * 24 * u * u, y, z + twist + cup);
        colour.setXYZ(n, shade, shade, shade);
      }
    }
    position.needsUpdate = colour.needsUpdate = true;
    sheet.mesh.geometry.computeVertexNormals();
  }

  function remove(sheet: Sheet) {
    scene.remove(sheet.group);
    sheet.mesh.geometry.dispose();
    sheet.mesh.material.map?.dispose();
    sheet.mesh.material.dispose();
    sheets.splice(sheets.indexOf(sheet), 1);
  }

  return {
    resize(width, h, slotWidth) {
      slot = slotWidth;
      height = h;
      renderer.setSize(width, h, false);
      camera.aspect = width / h;
      const distance = h / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, -h / 2, distance);
      camera.far = distance * 2;
      camera.updateProjectionMatrix();
    },
    print(source) {
      sheets.forEach((s) => (s.fall = Math.max(s.fall, 0.001)));
      const map = new CanvasTexture(source);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const geometry = new PlaneGeometry(1, 1, COLS, ROWS);
      geometry.setAttribute('color', new BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
      const mesh = new Mesh(geometry, new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.92, metalness: 0, vertexColors: true, color: new Color(0xffffff) }));
      mesh.frustumCulled = false;
      const group = new Group();
      group.add(mesh);
      scene.add(group);
      sheets.push({ group, mesh, feed: 0.06, fall: 0 });
    },
    scroll(p) {
      progress = p;
    },
    pointer(x, y) {
      aim.x = x;
      aim.y = y;
    },
    render(seconds, dt) {
      now.x += (aim.x - now.x) * Math.min(1, dt * 3);
      now.y += (aim.y - now.y) * Math.min(1, dt * 3);
      sway *= Math.exp(-dt * 2.2);
      for (const sheet of [...sheets]) {
        const last = sheet === sheets[sheets.length - 1];
        if (sheet.fall) {
          sheet.fall += dt;
          const t = sheet.fall;
          sheet.group.position.set(-60 * t, -1500 * t * t, 160 * t);
          sheet.group.rotation.set(-0.35 * t, 0, -0.42 * t);
          if (sheet.group.position.y < -height * 1.7) {
            remove(sheet);
            continue;
          }
        } else {
          // A steady motor, easing only into the stop.
          const target = 1;
          const speed = 0.42;
          const gap = target - sheet.feed;
          sheet.feed += Math.min(gap, dt * Math.min(speed, 0.03 + gap * 2.4));
          // Scrolled away: the page lets go of the printer and drops into the next section, and climbs back on the way up.
          const drop = last ? Math.max(0, (progress - 0.55) / 0.45) : 0;
          sheet.group.position.set(drop * -40, -height * 1.15 * drop * drop, drop * 120);
          sheet.group.rotation.set(-0.3 * drop, 0, -0.32 * drop);
        }
        bend(sheet, seconds);
      }
      renderer.render(scene, camera);
    },
    busy: () => sheets.some((s) => !s.fall && s.feed < 0.985),
    dispose() {
      [...sheets].forEach(remove);
      renderer.dispose();
    },
  };
}
