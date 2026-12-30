/** Hero 5: a picture drawn in thermal dots on the graphics card. Warm places get bigger, glowing dots. */
import { CanvasTexture, Color, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';

export interface HeatField {
  /** Picture in black on white, the size of the stage. `night` prints the light parts instead of the dark ones. */
  picture(page: HTMLCanvasElement, night: boolean, ink: string): void;
  resize(width: number, height: number): void;
  /** Warms the paper at a point (0..1 across and down). */
  warm(x: number, y: number, size: number): void;
  /** 0..1: how far the print head has gone down, and how far the view has moved in to the dots. */
  state: { printed: number; close: number };
  render(dt: number): void;
  dispose(): void;
}

export function createHeatField(canvas: HTMLCanvasElement): HeatField {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  const ratio = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(ratio);
  const heat = document.createElement('canvas');
  heat.width = 192;
  heat.height = 120;
  const h = heat.getContext('2d')!;
  h.fillStyle = '#000';
  h.fillRect(0, 0, 192, 120);
  const heatMap = new CanvasTexture(heat);
  const state = { printed: 0, close: 0 };
  let picture: CanvasTexture | null = null;
  const material = new ShaderMaterial({
    transparent: true,
    uniforms: { page: { value: null }, heat: { value: heatMap }, size: { value: new Vector2(1, 1) }, cell: { value: 7 }, ratio: { value: ratio }, printed: { value: 0 }, close: { value: 0 }, night: { value: 0 }, ink: { value: new Color('#000') }, ready: { value: 0 } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D page; uniform sampler2D heat; uniform vec2 size; uniform float cell, ratio, printed, close, night, ready; uniform vec3 ink;
      void main(){
        vec2 p = gl_FragCoord.xy / ratio; p.y = size.y - p.y;
        // Moving in: the same dots seen from closer, around a point on the page.
        vec2 eye = size * vec2(0.5, 0.62);
        float zoom = exp(close * 3.2);
        p = eye + (p - eye) / zoom;
        vec2 dot0 = (floor(p / cell) + 0.5) * cell;
        vec2 uv = vec2(dot0.x / size.x, 1.0 - dot0.y / size.y);
        float light = texture2D(page, uv).r;
        float dark = mix(1.0 - light, light, night);
        dark = smoothstep(0.03, 0.96, dark);
        float row = dot0.y / size.y;
        float on = step(row, printed) * ready;
        float hot = max(0.0, texture2D(heat, uv).r - 0.05);
        float fresh = on * smoothstep(0.1, 0.0, printed - row) * step(printed, 1.05);
        float warmth = clamp(max(hot, fresh), 0.0, 1.0);
        float r = cell * (0.6 * sqrt(dark) * on * (1.0 + hot * 0.25) + hot * 0.2 * (1.0 - dark));
        float edge = 0.6 / (ratio * zoom);
        float a = 1.0 - smoothstep(r - edge, r + edge, length(p - dot0));
        if (r < 0.35) a = 0.0;
        vec3 ember = mix(vec3(0.80, 0.22, 0.05), vec3(1.0, 0.58, 0.32), warmth);
        gl_FragColor = vec4(mix(ink, ember, smoothstep(0.02, 0.6, warmth)), a);
      }`,
  });
  const scene = new Scene();
  const geometry = new PlaneGeometry(2, 2);
  const quad = new Mesh(geometry, material);
  quad.frustumCulled = false;
  scene.add(quad);
  const camera = new OrthographicCamera();
  let cool = 0;
  return {
    state,
    picture(page, night, ink) {
      picture?.dispose();
      picture = new CanvasTexture(page);
      material.uniforms.page.value = picture;
      material.uniforms.night.value = night ? 1 : 0;
      material.uniforms.ink.value = new Color().setStyle(ink, '');
      material.uniforms.ready.value = 1;
    },
    resize(width, height) {
      renderer.setSize(width, height, false);
      material.uniforms.size.value.set(width, height);
      material.uniforms.cell.value = width < 700 ? 3.6 : 5.2;
    },
    warm(x, y, size) {
      const cx = x * 192;
      const cy = y * 120;
      const wide = (material.uniforms.size.value as Vector2).x;
      const r = Math.max(5, (size / wide) * 192);
      const squash = (120 / (material.uniforms.size.value as Vector2).y) * (wide / 192);
      h.save();
      h.translate(cx, cy);
      h.scale(1, squash);
      const g = h.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, 'rgba(255,255,255,.8)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      // Lighten, not add: resting in one place never burns a solid blob, on any refresh rate.
      h.globalCompositeOperation = 'lighten';
      h.fillStyle = g;
      h.fillRect(-r, -r, r * 2, r * 2);
      h.restore();
    },
    render(dt) {
      // The paper cools at the same speed on every screen.
      cool += dt * 1.9;
      if (cool > 0.03) {
        h.fillStyle = `rgba(0,0,0,${Math.min(1, cool)})`;
        h.fillRect(0, 0, 192, 120);
        cool = 0;
      }
      heatMap.needsUpdate = true;
      material.uniforms.printed.value = state.printed;
      material.uniforms.close.value = state.close;
      renderer.render(scene, camera);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      heatMap.dispose();
      picture?.dispose();
      renderer.dispose();
    },
  };
}
