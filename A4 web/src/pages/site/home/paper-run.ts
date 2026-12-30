/**
 * A run of A4 pages that never stops, as real 3D paper (Three.js). Each page is one sheet that follows the same path: out
 * of the slot, over the edge and down. The path is worked out once a frame; the graphics card bends the sheets along it.
 * One authored pixel is one unit at the slot, so the paper lines up with the product photo above it.
 */
import { DoubleSide, LinearMipmapLinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, TextureLoader, Vector2, WebGLRenderer, type IUniform } from 'three';

const RATIO = 1.414;
const STEPS = 48;
/** How much paper is followed, in page lengths. */
const REACH = 2.4;

const BEND = `
  uniform vec2 path[${STEPS + 1}]; uniform float slot, reach, lead, len; uniform vec3 shift; uniform float seconds, tilt;
  varying vec2 at; varying float along; varying float slope;
  void main() {
    at = uv;
    float s = lead - len * uv.y;
    along = s;
    float k = clamp(s / reach, 0., 1.) * ${STEPS}.;
    int i = int(min(floor(k), ${STEPS - 1}.));
    vec2 a = path[i]; vec2 b = path[i + 1];
    vec2 p = mix(a, b, k - float(i));
    slope = atan(a.x - b.x, b.y - a.y);
    float u = max(0., s) / (slot * ${RATIO});
    float x = uv.x - .5;
    // Thermal paper keeps some of the roll's curl across the sheet, and the free end swings a little.
    p.y += x * x * 60. * min(u, 1.4) + x * u * (tilt * 60. + sin(seconds * .9) * 16.);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vec3(x * slot + tilt * 22. * u * u, p.x, p.y) + shift, 1.);
  }`;

export interface PaperRun {
  /** Sizes in authored px; `density` is how many real pixels one of them takes. */
  resize(width: number, height: number, slot: number, density: number): void;
  pointer(x: number): void;
  /** 1 is the normal pace. */
  pace(speed: number): void;
  /** Loads a page ahead of time. */
  ready(src: string): void;
  render(dt: number): void;
  dispose(): void;
}

/** `next` is asked for a picture each time a new page starts; `progress` says how much of it is out (0..1). */
export function createPaperRun(canvas: HTMLCanvasElement, seconds: number, next: () => string, progress: (p: number) => void): PaperRun {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 10, 6000);
  const path = Array.from({ length: STEPS + 1 }, () => new Vector2());
  const all: Record<string, IUniform> = { path: { value: path }, slot: { value: 300 }, reach: { value: 1000 }, seconds: { value: 0 }, tilt: { value: 0 }, floor: { value: 1 } };
  const geometry = new PlaneGeometry(1, 1, 8, 64);
  const loader = new TextureLoader();
  const pictures = new Map<string, Texture>();
  const picture = (src: string) => {
    let t = pictures.get(src);
    if (!t) {
      t = loader.load(src, (made) => {
        made.userData.ready = true;
        renderer.initTexture(made);
      });
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      t.minFilter = LinearMipmapLinearFilter;
      pictures.set(src, t);
    }
    return t;
  };

  const sheet = () => {
    const material = new ShaderMaterial({
      uniforms: { ...all, lead: { value: 0 }, len: { value: 400 }, shift: { value: { x: 0, y: 0, z: 0 } }, page: { value: null }, has: { value: 0 } },
      vertexShader: BEND,
      fragmentShader: `uniform sampler2D page; uniform float has, slot, floor; varying vec2 at; varying float along; varying float slope;
        void main() {
          if (along < 0.) discard;
          vec3 ink = has > .5 ? texture2D(page, at).rgb : vec3(1.);
          float light = .9 + .1 * cos((slope - .75) * 2.2);
          light *= mix(.46, 1., smoothstep(0., slot * .13, along));
          light -= .05 * smoothstep(.4, .5, abs(at.x - .5));
          float cut = min(at.y, 1. - at.y) / fwidth(at.y);
          float tear = (1. - smoothstep(.8, 1.8, cut)) * step(.5, fract(at.x * 60.));
          vec3 colour = mix(ink * vec3(.985, .985, .97), vec3(.62), tear) * light;
          float fade = smoothstep(0., .24, gl_FragCoord.y / floor);
          gl_FragColor = vec4(colour * fade, fade);
        }`,
      side: DoubleSide, transparent: true, premultipliedAlpha: true,
    });
    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    scene.add(mesh);
    return { mesh, u: material.uniforms };
  };
  const shadow = new Mesh(
    geometry,
    new ShaderMaterial({
      uniforms: { ...all, lead: { value: 0 }, len: { value: 0 }, shift: { value: { x: 16, y: -12, z: -46 } } },
      vertexShader: BEND,
      fragmentShader: `uniform float floor; varying vec2 at; varying float along; varying float slope;
        void main() {
          if (along < 0.) discard;
          float a = smoothstep(0., .1, at.x) * smoothstep(1., .9, at.x) * smoothstep(0., .06, at.y) * .2 * smoothstep(0., .3, gl_FragCoord.y / floor);
          gl_FragColor = vec4(0., 0., 0., a);
        }`,
      side: DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true,
    }),
  );
  shadow.frustumCulled = false;
  scene.add(shadow);

  const sheets = Array.from({ length: Math.ceil(REACH) + 1 }, sheet);
  /** Pages on the paper now, newest first. */
  let run: { sheet: (typeof sheets)[number]; lead: number; src: string }[] = [];
  let length = 420;
  let time = 0;
  let speed = 1;
  let goal = 1;
  let aim = 0;

  const start = (lead: number) => {
    const free = sheets.find((s) => !run.some((r) => r.sheet === s)) ?? run.pop()!.sheet;
    const src = next();
    run.unshift({ sheet: free, lead, src });
  };

  return {
    resize(width, height, slot, density) {
      const before = length;
      length = slot * RATIO;
      run.forEach((r) => (r.lead *= length / before));
      all.slot.value = slot;
      all.reach.value = length * REACH;
      renderer.setPixelRatio(density);
      renderer.setSize(width, height, false);
      all.floor.value = canvas.height;
      const distance = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
      camera.aspect = width / height;
      camera.position.set(0, -height / 2, distance);
      camera.far = distance * 2;
      camera.updateProjectionMatrix();
    },
    pointer(x) {
      aim = x;
    },
    pace(v) {
      goal = v;
    },
    ready(src) {
      picture(src);
    },
    render(dt) {
      time += dt;
      speed += (goal - speed) * Math.min(1, dt * 5);
      all.seconds.value = time;
      all.tilt.value += (aim - all.tilt.value) * Math.min(1, dt * 3);
      const step = (dt * speed * length) / seconds;
      run.forEach((r) => (r.lead += step));
      if (!run.length) start(0);
      else if (run[0].lead >= length) start(run[0].lead - length);
      run = run.filter((r) => r.lead - length < length * REACH);

      const ds = (length * REACH) / STEPS;
      let y = 0;
      let z = 0;
      path[0].set(0, 0);
      for (let i = 1; i <= STEPS; i++) {
        const u = ((i - 0.5) / STEPS) * REACH;
        const curl = Math.min(1, Math.max(0, (u - 0.55) / 0.8));
        const angle = 1.2 * (1 - Math.exp(-u * 4.2)) - 0.62 * curl * curl * (3 - 2 * curl) + Math.sin(time * 1.4 - u * 3.2) * 0.045 * Math.min(1, u);
        // The photo looks down on the printer by about 30 degrees.
        y -= (Math.cos(angle) * 0.5 + Math.sin(angle) * 0.87) * ds;
        z += (Math.cos(angle) * 0.87 - Math.sin(angle) * 0.5) * ds;
        path[i].set(y, z);
      }
      sheets.forEach((s) => (s.mesh.visible = false));
      for (const r of run) {
        const map = picture(r.src);
        r.sheet.mesh.visible = true;
        r.sheet.u.lead.value = r.lead;
        r.sheet.u.len.value = length;
        r.sheet.u.page.value = map;
        r.sheet.u.has.value = map.userData.ready ? 1 : 0;
      }
      const front = Math.min(length * REACH, run[run.length - 1].lead);
      const cast = (shadow.material as ShaderMaterial).uniforms;
      cast.lead.value = cast.len.value = front;
      progress(Math.min(1, run[0].lead / length));
      renderer.render(scene, camera);
    },
    dispose() {
      pictures.forEach((t) => t.dispose());
      sheets.forEach((s) => (s.mesh.material as ShaderMaterial).dispose());
      (shadow.material as ShaderMaterial).dispose();
      geometry.dispose();
      renderer.dispose();
    },
  };
}
