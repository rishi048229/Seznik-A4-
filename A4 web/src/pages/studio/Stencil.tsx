import { Camera, CircleCheck, ImageIcon, Info, Minus, Plus, Repeat, WandSparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { EASE } from '~/components/motion';
import { Group, PageHead, Segmented, Toggle, useToast } from '~/components/ui';
import { loadImage, makeStencil, toCanvas, type StencilMode } from '~/lib/stencil';
import { saveCustomTattoo } from '~/lib/tattoos';

type Source = { canvas: HTMLCanvasElement; preview: string; name: string };

/**
 * Photo → stencil (the app's tattoo/stencil screen). The line maths is a port of the app's native
 * stencil maker and runs in this browser. "Use this stencil" keeps it with your designs, where it
 * prints mirrored or not at the size you pick.
 */
export function Stencil() {
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [mode, setMode] = useState<StencilMode>('lines');
  const [detail, setDetail] = useState(3);
  const [thickness, setThickness] = useState(2);
  const [clean, setClean] = useState(true);
  const [showOriginal, setShowOriginal] = useState(false);
  const [working, setWorking] = useState(false);
  const [toast, showToast] = useToast();
  const gallery = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const reduce = useReducedMotion();

  async function choose(file: File) {
    try {
      const url = URL.createObjectURL(file);
      const image = await loadImage(url);
      URL.revokeObjectURL(url);
      const canvas = toCanvas(image, 1800);
      setSource({ canvas, preview: canvas.toDataURL('image/jpeg', 0.85), name: file.name });
      setResult(null);
      setShowOriginal(false);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not open the photo');
    }
  }

  // Remake the stencil whenever the photo or a setting changes (after a short pause).
  useEffect(() => {
    if (!source) return;
    setWorking(true);
    const timer = setTimeout(() => {
      try {
        setResult(makeStencil(source.canvas, { mode, detail, thickness, clean }).toDataURL('image/png'));
      } catch {
        showToast('Could not make the stencil. Try a smaller photo.');
      } finally {
        setWorking(false);
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [source, mode, detail, thickness, clean, showToast]);

  function keepStencil() {
    if (!result || !source) return;
    const id = `custom-${Date.now()}`;
    const base = source.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 28) || 'Photo';
    try {
      saveCustomTattoo({ id, name: `${base} stencil`, uri: result, createdAt: Date.now() });
      navigate(`/tattoo/${id}`);
    } catch {
      showToast('This browser’s storage is full. Remove an old design in Tattoos first.');
    }
  }

  const pickers = (
    <>
      <input ref={gallery} type="file" accept="image/*" hidden onChange={(event) => pick(event.target)} />
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(event) => pick(event.target)} />
    </>
  );
  function pick(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = '';
    if (file) void choose(file);
  }

  return (
    <>
      <PageHead eyebrow="Tattoo studio" title="Photo to stencil" back="/tattoos" />
      {pickers}
      {!source ? (
        <motion.div className="pick-hero" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
          <span className="pick-art">
            <WandSparkles size={52} />
          </span>
          <h2>Any photo, ready to trace</h2>
          <p className="small muted">
            A client’s reference, a sketch on paper or a portrait. We turn it into clean black lines you can print on stencil paper.
          </p>
          <div className="pick-actions">
            <button type="button" className="btn btn-primary" onClick={() => gallery.current?.click()}>
              <ImageIcon size={18} /> Pick a photo
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => camera.current?.click()}>
              <Camera size={18} /> Camera
            </button>
          </div>
          <p className="caption">Your photo stays in this browser. Nothing is uploaded.</p>
        </motion.div>
      ) : (
        <div className="tattoo-layout">
          <div className="editor-form">
            <Group title="Style">
              <Segmented<StencilMode>
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'lines', label: 'Linework' },
                  { value: 'outline', label: 'Outline' },
                  { value: 'solid', label: 'Blackwork' },
                ]}
              />
              <p className="caption">
                {mode === 'lines' ? 'Sketch lines, like a pencil drawing.' : mode === 'outline' ? 'Edges only.' : 'Solid black areas.'}
              </p>
            </Group>
            <Group title="Detail">
              <Count value={detail} onChange={setDetail} label="Detail" />
              <p className="caption">Lower keeps only the main lines. Higher keeps hair, texture and shading lines.</p>
            </Group>
            <Group title="Line thickness">
              <Count value={thickness} onChange={setThickness} label="Thickness" />
            </Group>
            <Group>
              <Toggle label="Clean up specks (removes tiny dots and noise)" checked={clean} onChange={setClean} />
              <p className="honest-note">
                <Info size={16} />
                <span>Background removal needs the phone app (it uses Google’s on-device model). On the web, crop the photo close to the subject first.</span>
              </p>
            </Group>
          </div>
          <div className="editor-form">
            <div className="stencil-stage">
              <img src={showOriginal || !result ? source.preview : result} alt={showOriginal ? 'Original photo' : 'Stencil'} />
              {working ? (
                <span className="stencil-working">
                  <i className="spin" /> Drawing lines…
                </span>
              ) : null}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowOriginal((value) => !value)}>
                <ImageIcon size={16} /> {showOriginal ? 'Show stencil' : 'Show original'}
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => gallery.current?.click()}>
                <Repeat size={16} /> Change photo
              </button>
            </div>
            <button type="button" className="btn btn-primary btn-block" disabled={!result || working} onClick={keepStencil}>
              <CircleCheck size={18} /> Use this stencil
            </button>
            <p className="caption" style={{ textAlign: 'center' }}>
              Next: pick the size in cm and print, mirrored for transfer paper.
            </p>
          </div>
        </div>
      )}
      {toast}
    </>
  );
}

function Count({ value, onChange, label }: { value: number; onChange: (value: number) => void; label: string }) {
  return (
    <div className="stepper">
      <button type="button" aria-label={`Less ${label.toLowerCase()}`} disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))}>
        <Minus size={18} />
      </button>
      <output aria-live="polite">
        {value} of 5
      </output>
      <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= 5} onClick={() => onChange(Math.min(5, value + 1))}>
        <Plus size={18} />
      </button>
    </div>
  );
}
