import { Camera, CircleCheck, FileCode2, ImageIcon, Info, Repeat, WandSparkles } from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { wrapPrintHtml } from '@/lib/documents/html';
import { MIRROR_EXPLAINER, stencilPreset, type StencilPaperPresetId } from '@/lib/tattoos/paper-presets';
import { PLACEMENTS, placementById, sizeHint } from '@/lib/tattoos/placements';
import { inkCoverage, makeStencilMask, trimToInk, type StencilMode } from '@/lib/tattoos/stencil-core';
import { fitsOneSheet, sizeLabel, stencilPrintHtml, tilePlan } from '@/lib/tattoos/stencil-sheets';
import { isSvgFile, sanitizeSvg, svgDataUri } from '@/lib/tattoos/svg-sanitize';
import { EASE } from '~/components/motion';
import { EditorPage, Group, PageHead, Segmented, Toggle, useStoredState, useToast } from '~/components/ui';
import { canvasPixels, loadImage, maskToCanvas, toCanvas } from '~/lib/stencil';
import { findTattoo, saveCustomTattoo, tattooSrc, useCustomTattoos } from '~/lib/tattoos';
import { PresetPicker } from './tattoo-ui';
import './tattoo.css';

type Source = { canvas: HTMLCanvasElement; preview: string; name: string; kind: 'photo' | 'svg' | 'flash' };
type Result = { uri: string; width: number; height: number; coverage: number };

const MAX_SIDE = 1600;

const MODES: { value: StencilMode; label: string; hint: string }[] = [
  { value: 'lines', label: 'Linework', hint: 'Sketch lines from a photo, like a pencil drawing.' },
  { value: 'outline', label: 'Outline', hint: 'Edges only: the cleanest stencil for portraits and objects.' },
  { value: 'solid', label: 'Blackwork', hint: 'Solid black areas for blackwork and silhouettes.' },
  { value: 'threshold', label: 'Drawing', hint: 'Every grey turns fully black or white: best for drawings, scans and line art.' },
];

/** Draws a sanitized SVG on white paper, its long side MAX_SIDE px. */
async function svgCanvas(svg: string, width: number, height: number) {
  const image = await loadImage(svgDataUri(svg));
  const scale = MAX_SIDE / Math.max(width, height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * The stencil maker: photo, drawing or SVG → clean stencil lines → true-size print on thermal stencil paper,
 * split across sheets when the piece is bigger than A4. Everything runs in this browser.
 */
export function Stencil() {
  const [params] = useSearchParams();
  const mine = useCustomTattoos();
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [mode, setMode] = useState<StencilMode>('lines');
  const [detail, setDetail] = useState(3);
  const [thickness, setThickness] = useState(2);
  const [threshold, setThreshold] = useState(50);
  const [clean, setClean] = useState(true);
  const [invert, setInvert] = useState(false);
  const [trim, setTrim] = useState(true);
  const [mirror, setMirror] = useStoredState<boolean>('tattoo.mirror', true);
  const [presetId, setPresetId] = useStoredState<StencilPaperPresetId>('tattoo.preset', 'standard');
  const [widthCm, setWidthCm] = useState(10);
  const [placeId, setPlaceId] = useState<string>('forearm');
  const [overlap, setOverlap] = useState(12);
  const [scaleBar, setScaleBar] = useState(true);
  const [showOriginal, setShowOriginal] = useState(false);
  const [working, setWorking] = useState(false);
  const [toast, showToast] = useToast();
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const preset = stencilPreset(presetId);
  const placement = placementById(placeId);

  // ?design=<flash or own design id>: start from a library design (from a design's page).
  const designParam = params.get('design');
  useEffect(() => {
    if (!designParam) return;
    const design = findTattoo(designParam, mine);
    if (!design) return;
    let live = true;
    loadImage(tattooSrc(design))
      .then((image) => {
        if (!live) return;
        const canvas = toCanvas(image, MAX_SIDE, '#fff');
        setSource({ canvas, preview: canvas.toDataURL('image/png'), name: design.name, kind: 'flash' });
        setMode('threshold');
      })
      .catch(() => showToast('Could not open that design'));
    return () => {
      live = false;
    };
    // Only when the link changes, not when the artist's own designs list does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [designParam]);

  async function choose(file: File) {
    try {
      if (isSvgFile(file.name, file.type)) {
        const safe = sanitizeSvg(await file.text());
        const canvas = await svgCanvas(safe.svg, safe.width, safe.height);
        setSource({ canvas, preview: canvas.toDataURL('image/png'), name: file.name, kind: 'svg' });
        setMode('threshold');
        setThreshold(60);
      } else {
        const url = URL.createObjectURL(file);
        const image = await loadImage(url);
        URL.revokeObjectURL(url);
        const canvas = toCanvas(image, MAX_SIDE, '#fff');
        setSource({ canvas, preview: canvas.toDataURL('image/jpeg', 0.85), name: file.name, kind: 'photo' });
        setMode('lines');
      }
      setResult(null);
      setShowOriginal(false);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not open that file');
    }
  }

  // Remake the stencil whenever the picture or a line setting changes (after a short pause).
  const pixels = useMemo(() => (source ? canvasPixels(source.canvas) : null), [source]);
  useEffect(() => {
    if (!pixels) return;
    setWorking(true);
    const timer = setTimeout(() => {
      try {
        const mask = makeStencilMask(pixels, { mode, detail, thickness, clean, threshold, invert });
        const shaped = trim && !invert ? trimToInk(mask) : mask;
        const canvas = maskToCanvas(shaped);
        setResult({ uri: canvas.toDataURL('image/png'), width: shaped.width, height: shaped.height, coverage: inkCoverage(shaped) });
      } catch {
        showToast('Could not make the stencil. Try a smaller picture.');
      }
      setWorking(false);
    }, 140);
    return () => clearTimeout(timer);
  }, [pixels, mode, detail, thickness, clean, threshold, invert, trim, showToast]);

  const widthMm = Math.max(5, Math.round(widthCm * 10));
  const heightMm = result ? Math.round((widthMm * result.height) / result.width) : widthMm;
  const oneSheet = fitsOneSheet(widthMm, heightMm);
  const plan = tilePlan(widthMm, heightMm, overlap);
  const name = source ? source.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'Stencil' : 'Stencil';
  const html = useMemo(
    () =>
      result
        ? stencilPrintHtml({ src: result.uri, widthMm, heightMm, name, placement: placement?.label, mirrored: mirror, label: true, scaleBar, overlapMm: overlap })
        : wrapPrintHtml(''),
    [result, widthMm, heightMm, name, placement?.label, mirror, scaleBar, overlap]
  );

  function keepStencil() {
    if (!result) return;
    const id = `custom-${Date.now()}`;
    try {
      saveCustomTattoo({ id, name: `${name} stencil`, uri: result.uri, createdAt: Date.now() });
      navigate(`/tattoo/${id}?cm=${widthCm}`);
    } catch {
      showToast('This browser’s storage is full. Remove an old design in Tattoos first.');
    }
  }

  function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (file) void choose(file);
  }

  const pickers = (
    <>
      <input ref={gallery} type="file" accept="image/*,.svg,image/svg+xml" hidden onChange={(event) => pick(event.target)} />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(event) => pick(event.target)} />
    </>
  );

  if (!source) {
    return (
      <>
        <PageHead eyebrow="Tattoo studio" title="Stencil maker" back="/tattoos" />
        {pickers}
        <motion.div className="pick-hero" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
          <span className="pick-art">
            <WandSparkles size={52} />
          </span>
          <h2>Any reference, ready to transfer</h2>
          <p className="small muted">
            A client’s photo, a sketch on paper, a scan or an SVG. Set the lines, size it in cm for the body part, and print it on thermal stencil paper,
            across several sheets for big pieces.
          </p>
          <div className="pick-actions">
            <button type="button" className="btn btn-primary" onClick={() => gallery.current?.click()}>
              <ImageIcon size={18} /> Photo or SVG
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => camera.current?.click()}>
              <Camera size={18} /> Camera
            </button>
          </div>
          <p className="caption">
            <FileCode2 size={13} style={{ verticalAlign: -2 }} /> SVG files are cleaned (no scripts or links) and drawn here. Nothing is uploaded.
          </p>
        </motion.div>
        {toast}
      </>
    );
  }

  const coverage = result ? Math.round(result.coverage * 100) : 0;
  return (
    <EditorPage
      eyebrow="Tattoo studio"
      title="Stencil maker"
      caption={`${sizeLabel(widthMm, heightMm)} · ${oneSheet ? '1 sheet' : `${plan.sheets} sheets (${plan.cols} × ${plan.rows})`}${mirror ? ' · mirrored' : ''}`}
      back="/tattoos"
      html={html}
      fileName={`${name} stencil ${sizeLabel(widthMm, heightMm)}`}
      kind="tattoo"
      canPrint={Boolean(result) && !working}
      emptyHint="Drawing lines…"
      printOptions={{ density: preset.density, paper: 'tattoo' }}>
      {pickers}
      <div className="ink-page" style={{ gap: 10 }}>
        <div className={`ink-stage${mirror && !showOriginal ? ' mirrored' : ''}`}>
          <img src={showOriginal || !result ? source.preview : result.uri} alt={showOriginal ? 'Original picture' : 'Stencil'} />
          <span className="ink-stage-tag">{showOriginal ? 'Original' : mirror ? 'Stencil · mirrored' : 'Stencil'}</span>
          {working ? (
            <span className="stencil-working">
              <i className="spin" /> Drawing lines…
            </span>
          ) : null}
        </div>
        <div className="ink-row">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowOriginal((value) => !value)}>
            <ImageIcon size={16} /> {showOriginal ? 'Show stencil' : 'Show original'}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => gallery.current?.click()}>
            <Repeat size={16} /> Change picture
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={!result || working} onClick={keepStencil}>
            <CircleCheck size={16} /> Save to my designs
          </button>
        </div>
        {result ? (
          <div className="ink-meter" style={{ ['--fill' as string]: `${Math.min(100, coverage * 2)}%` }}>
            <span>Ink {coverage}%</span>
            <i />
            <span>{coverage > 35 ? 'Heavy: may smudge on skin. Try Outline or less detail.' : coverage < 2 ? mode === 'threshold' ? 'Very light: raise the ink level.' : 'Very light: raise the ink level or detail.' : 'Clean transfer'}</span>
          </div>
        ) : null}
      </div>

      <Group title="Lines" hint={MODES.find((item) => item.value === mode)?.hint}>
        <Segmented<StencilMode> value={mode} onChange={setMode} options={MODES.map(({ value, label }) => ({ value, label }))} />
        <Range label="Ink level" value={threshold} min={0} max={100} onChange={setThreshold} note={mode === 'threshold' ? 'Higher turns more greys into ink.' : '50 is automatic. Higher keeps more lines.'} />
        {mode !== 'threshold' ? <Range label="Detail" value={detail} min={1} max={5} onChange={setDetail} note="Lower keeps only the main lines; higher keeps hair and texture." /> : null}
        <Range label="Line thickness" value={thickness} min={1} max={5} onChange={setThickness} note="Thicker lines survive the transfer better on big pieces." />
        <Toggle label="Clean up specks (removes tiny dots and noise)" checked={clean} onChange={setClean} />
        <Toggle label="Invert (white lines on black)" checked={invert} onChange={setInvert} />
        <Toggle label="Trim the paper around the design" checked={trim} onChange={setTrim} />
        <p className="honest-note">
          <Info size={16} />
          <span>Background removal needs the phone app (Google’s on-device model). On the web, crop the photo close to the subject first.</span>
        </p>
      </Group>

      <Group title="Size on the body" hint={sizeHint(placement, widthCm) ?? undefined}>
        <div className="ink-places" role="group" aria-label="Placement">
          {PLACEMENTS.map((place) => (
            <button
              key={place.id}
              type="button"
              aria-pressed={placeId === place.id}
              onClick={() => {
                setPlaceId(place.id);
                setWidthCm(place.cm);
              }}>
              <b>{place.label}</b>
              <small>
                {place.min}–{place.max} cm
              </small>
            </button>
          ))}
        </div>
        <label className="ink-size">
          <span>Width</span>
          <input type="number" min={1} max={120} step={0.5} value={widthCm} onChange={(event) => setWidthCm(Math.min(120, Math.max(1, Number(event.target.value) || 1)))} aria-label="Width in centimetres" />
          <span>cm · height {(heightMm / 10).toFixed(1)} cm (keeps the shape)</span>
        </label>
        {placement ? <p className="caption">{placement.note}</p> : null}
        {oneSheet ? (
          <p className="caption">Fits on one A4 sheet at true size. Check the 5 cm bar with a ruler.</p>
        ) : (
          <>
            <div className="ink-callout">
              <Info size={16} />
              <span>
                Too big for one A4: prints on <b>{plan.sheets} sheets</b> ({plan.cols} across × {plan.rows} down). Each sheet overlaps the next by {overlap} mm with
                + marks: lay the sheets so the crosses sit on top of each other.
              </span>
            </div>
            <Segmented label="Overlap" value={overlap} onChange={setOverlap} options={[{ value: 10, label: '10 mm' }, { value: 12, label: '12 mm' }, { value: 20, label: '20 mm' }]} />
          </>
        )}
        <Toggle label="5 cm check bar on the sheet" checked={scaleBar} onChange={setScaleBar} />
      </Group>

      <Group title="Stencil paper">
        <PresetPicker value={presetId} onChange={(id) => {
          setPresetId(id);
          setThickness(stencilPreset(id).thickness);
        }} />
        <Toggle label="Mirror for transfer" checked={mirror} onChange={setMirror} />
        <p className="caption">{MIRROR_EXPLAINER}</p>
      </Group>
      {toast}
    </EditorPage>
  );
}

function Range({ label, value, min, max, onChange, note }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void; note?: string }) {
  return (
    <label className="ink-range">
      <header>
        <span>{label}</span>
        <output>{value}</output>
      </header>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      {note ? <span className="caption">{note}</span> : null}
    </label>
  );
}
