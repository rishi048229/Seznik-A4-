import { Camera, Crop, Eraser, ImagePlus, Info, RotateCcw, RotateCw, ScanLine, Trash2 } from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router';

import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { sendPages } from '@/lib/handwriting/edit';
import { signatureSvg } from '@/lib/signature-svg';
import { EASE } from '~/components/motion';
import { SignaturePad } from '~/components/SignaturePad';
import { EditorPage, Group, PageHead, Segmented, Toggle, useStoredState, useToast } from '~/components/ui';
import { loadImage } from '~/lib/stencil';

type Box = { x: number; y: number; w: number; h: number };
type Page = { id: string; original: string; rotation: number; rotated: string; crop: Box };
type Look = 'original' | 'clean' | 'grey';
type Place = 'left' | 'center' | 'right';

const FULL: Box = { x: 0, y: 0, w: 1, h: 1 };
const MAX_SIDE = 2200;

/** Draws the picture turned by `rotation` degrees, at most MAX_SIDE px. */
async function rotate(src: string, rotation: number) {
  const image = await loadImage(src);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const w = Math.round(image.width * scale);
  const h = Math.round(image.height * scale);
  const turned = rotation % 180 !== 0;
  const canvas = document.createElement('canvas');
  canvas.width = turned ? h : w;
  canvas.height = turned ? w : h;
  const context = canvas.getContext('2d')!;
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((rotation * Math.PI) / 180);
  context.drawImage(image, -w / 2, -h / 2, w, h);
  return canvas.toDataURL('image/jpeg', 0.9);
}

/** Crops and cleans one page for printing. "Clean" is greyscale with a contrast stretch, so paper goes white. */
async function finish(page: Page, look: Look) {
  const image = await loadImage(page.rotated);
  const sx = Math.round(page.crop.x * image.width);
  const sy = Math.round(page.crop.y * image.height);
  const sw = Math.max(1, Math.round(page.crop.w * image.width));
  const sh = Math.max(1, Math.round(page.crop.h * image.height));
  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh);
  if (look !== 'original') {
    const pixels = context.getImageData(0, 0, sw, sh);
    const data = pixels.data;
    const hist = new Uint32Array(256);
    for (let i = 0; i < data.length; i += 4) {
      const lum = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000;
      data[i] = lum;
      hist[Math.round(lum)] += 1;
    }
    // Stretch between the 2nd and 90th percentile: ink goes black, paper (and its shadows) goes white.
    let low = 0;
    let high = 255;
    if (look === 'clean') {
      const total = sw * sh;
      let seen = 0;
      for (let v = 0; v < 256; v += 1) {
        seen += hist[v];
        if (seen < total * 0.02) low = v;
        if (seen <= total * 0.9) high = v;
      }
      high = Math.max(high, low + 40);
    }
    for (let i = 0; i < data.length; i += 4) {
      const value = Math.max(0, Math.min(255, ((data[i] - low) * 255) / (high - low)));
      data[i] = data[i + 1] = data[i + 2] = value;
    }
    context.putImageData(pixels, 0, 0);
  }
  return canvas.toDataURL('image/jpeg', 0.88);
}

const newId = () => Math.random().toString(36).slice(2, 10);

/**
 * Scan & sign on the web: photos from the camera (getUserMedia) or files, cropped and turned by hand,
 * cleaned up, optionally signed, then printed or saved as PDF. The phone app's scanner finds the page
 * edges by itself; browsers have no such scanner, so that part is manual here.
 */
export function Scan() {
  const [pages, setPages] = useState<Page[]>([]);
  const [selected, setSelected] = useState(0);
  const [camera, setCamera] = useState(false);
  const [look, setLook] = useStoredState<Look>('scan.look', 'clean');
  const [sign, setSign] = useStoredState('scan.sign', false);
  const [strokes, setStrokes] = useStoredState<string[]>('scan.signature', []);
  const [place, setPlace] = useStoredState<Place>('scan.place', 'right');
  const [signAll, setSignAll] = useStoredState('scan.signAll', false);
  const [dated, setDated] = useStoredState('scan.dated', true);
  const [output, setOutput] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [toast, showToast] = useToast();
  const files = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();
  const navigate = useNavigate();

  /** In colour: blue and red pen are found by their colour. */
  async function removeWriting() {
    setAdding(true);
    try {
      sendPages(await Promise.all(pages.map((page) => finish(page, 'original'))));
      navigate('/remove-handwriting');
    } catch {
      showToast('Could not prepare the pages');
    }
    setAdding(false);
  }

  async function addSources(sources: string[]) {
    const added: Page[] = [];
    for (const src of sources) {
      const rotated = await rotate(src, 0);
      added.push({ id: newId(), original: src, rotation: 0, rotated, crop: FULL });
    }
    setPages((current) => [...current, ...added].slice(0, 30));
    // Show the newest page (the index is clamped to the last page when read).
    setSelected(Number.MAX_SAFE_INTEGER);
  }

  async function addFiles(list: File[]) {
    const urls = list.filter((file) => file.type.startsWith('image/')).map((file) => URL.createObjectURL(file));
    if (!urls.length) {
      showToast('Pick photos (JPG or PNG). For a PDF, use PDF & Docs.');
      return;
    }
    setAdding(true);
    try {
      await addSources(urls);
    } catch {
      showToast('Could not open one of those photos');
    }
    setAdding(false);
  }

  async function turn(by: number) {
    const page = pages[Math.min(selected, pages.length - 1)];
    if (!page) return;
    const rotation = (page.rotation + by + 360) % 360;
    const rotated = await rotate(page.original, rotation);
    setPages((current) => current.map((item) => (item.id === page.id ? { ...item, rotation, rotated, crop: FULL } : item)));
  }

  // Rebuild the printable pages after edits settle.
  useEffect(() => {
    if (!pages.length) {
      setOutput([]);
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      void Promise.all(pages.map((page) => finish(page, look))).then((done) => live && setOutput(done));
    }, 220);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [pages, look]);

  const signing = sign && strokes.length > 0;
  const date = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const stamp = `<div class="sig ${place}">${signatureSvg(strokes, 48)}${dated ? `<div class="date">${escapeHtml(date)}</div>` : ''}</div>`;
  const html = wrapPrintHtml(
    output
      .map((src, index) => `<div class="page"><img src="${src}" alt="" />${signing && (signAll || index === output.length - 1) ? stamp : ''}</div>`)
      .join(''),
    `@page { size: A4; margin: 6mm; }
     body { padding: 0; }
     .page { position: relative; height: 284mm; page-break-after: always; break-after: page; display: flex; align-items: flex-start; justify-content: center; }
     .page:last-child { page-break-after: auto; break-after: auto; }
     .page img { max-width: 100%; max-height: 284mm; object-fit: contain; }
     .sig { position: absolute; bottom: 12mm; text-align: center; }
     .sig.right { right: 12mm; } .sig.left { left: 12mm; } .sig.center { left: 50%; transform: translateX(-50%); }
     .date { font-size: 8pt; margin-top: 1mm; }`
  );

  const picker = (
    <input
      ref={files}
      type="file"
      accept="image/*"
      multiple
      hidden
      onChange={(event) => {
        const list = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (list.length) void addFiles(list);
      }}
    />
  );

  if (camera) {
    return (
      <>
        <PageHead eyebrow="Paper to PDF" title="Scan & sign" caption="Hold the page flat and fill the frame. Take as many pages as you need." />
        <CameraView
          count={pages.length}
          onShot={(src) => void addSources([src])}
          onClose={() => setCamera(false)}
          onError={(message) => {
            setCamera(false);
            showToast(message);
          }}
        />
        {toast}
      </>
    );
  }

  if (!pages.length) {
    return (
      <>
        <PageHead eyebrow="Paper to PDF" title="Scan & sign" />
        {picker}
        <motion.div className="pick-hero" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE }}>
          <span className="pick-art">
            <ScanLine size={52} />
          </span>
          <h2>Paper to a clean print</h2>
          <p className="small muted">Take photos of your pages, crop and straighten them, sign, then print or save as PDF.</p>
          <div className="pick-actions">
            <button type="button" className="btn btn-primary" onClick={() => setCamera(true)}>
              <Camera size={18} /> Use the camera
            </button>
            <button type="button" className="btn btn-ghost" disabled={adding} onClick={() => files.current?.click()}>
              <ImagePlus size={18} /> {adding ? 'Adding photos…' : 'Pick photos'}
            </button>
          </div>
          <p className="honest-note" style={{ textAlign: 'left', marginTop: 10 }}>
            <Info size={16} />
            <span>
              The phone app’s scanner finds the page edges and removes shadows by itself. Browsers can’t do that, so here you crop each page
              by hand. “Clean” still turns grey paper white.
            </span>
          </p>
        </motion.div>
        {toast}
      </>
    );
  }

  const page = pages[Math.min(selected, pages.length - 1)];
  return (
    <EditorPage
      eyebrow="Paper to PDF"
      title="Scan & sign"
      caption="Crop and turn each page, then print or save as PDF."
      html={html}
      fileName={`Scan ${new Date().toISOString().slice(0, 10)}`}
      kind="document"
      canPrint={output.length === pages.length}
      emptyHint="Preparing the pages…">
      {picker}
      <Group title={`Pages · ${pages.length}`}>
        <div className="scan-thumbs">
          {pages.map((item, index) => (
            <button key={item.id} type="button" className="scan-thumb" aria-pressed={item.id === page.id} onClick={() => setSelected(index)}>
              <img src={item.rotated} alt={`Page ${index + 1}`} />
              <span className="caption">{index + 1}</span>
            </button>
          ))}
        </div>
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={() => setCamera(true)}>
            <Camera size={18} /> Camera
          </button>
          <button type="button" className="btn btn-ghost" disabled={adding} onClick={() => files.current?.click()}>
            <ImagePlus size={18} /> {adding ? 'Adding…' : 'Add photos'}
          </button>
        </div>
        <button type="button" className="btn btn-ghost btn-block" disabled={adding} onClick={() => void removeWriting()}>
          <Eraser size={18} /> Remove handwriting
        </button>
      </Group>

      <Group title={`Page ${pages.indexOf(page) + 1}`} icon={<Crop size={16} />}>
        <Cropper key={`${page.id}:${page.rotation}`} src={page.rotated} crop={page.crop} onChange={(crop) => setPages((current) => current.map((item) => (item.id === page.id ? { ...item, crop } : item)))} />
        <div className="chip-row" style={{ flexWrap: 'wrap' }}>
          <button type="button" className="chip-btn" onClick={() => void turn(-90)}>
            <RotateCcw size={15} /> Turn left
          </button>
          <button type="button" className="chip-btn" onClick={() => void turn(90)}>
            <RotateCw size={15} /> Turn right
          </button>
          <button type="button" className="chip-btn" onClick={() => setPages((current) => current.map((item) => (item.id === page.id ? { ...item, crop: FULL } : item)))}>
            Undo crop
          </button>
          <button
            type="button"
            className="chip-btn"
            onClick={() => {
              setPages((current) => current.filter((item) => item.id !== page.id));
              setSelected((index) => Math.max(0, Math.min(index, pages.length - 1) - 1));
            }}>
            <Trash2 size={15} /> Remove page
          </button>
        </div>
        <p className="caption">Drag the corners to the page edges, or drag the box to move it.</p>
      </Group>

      <Group title="Look">
        <Segmented<Look>
          value={look}
          onChange={setLook}
          options={[
            { value: 'clean', label: 'Clean' },
            { value: 'grey', label: 'Grey' },
            { value: 'original', label: 'Original' },
          ]}
        />
        <p className="caption">
          {look === 'clean'
            ? 'Makes the paper white and the writing black. Best for documents.'
            : look === 'grey'
              ? 'Keeps the shades, without colour. Best for photos and stamps.'
              : 'Your photo as it was taken. Shadows and grey paper will print.'}
        </p>
      </Group>

      <Group title="Sign it">
        <Toggle label="Your signature, printed on the page" checked={sign} onChange={setSign} />
        {sign ? (
          <>
            <SignaturePad strokes={strokes} onChange={setStrokes} />
            <Segmented<Place>
              label="Where on the page"
              value={place}
              onChange={setPlace}
              options={[
                { value: 'left', label: 'Left' },
                { value: 'center', label: 'Middle' },
                { value: 'right', label: 'Right' },
              ]}
            />
            <Toggle label="Sign every page (off: only the last)" checked={signAll} onChange={setSignAll} />
            <Toggle label="Add today’s date" checked={dated} onChange={setDated} />
            <p className="caption">Your signature is kept in this browser for next time.</p>
          </>
        ) : null}
      </Group>
      {toast}
    </EditorPage>
  );
}

/** A crop box over the picture: drag a corner to resize, drag inside to move. Values are fractions of the picture. */
function Cropper({ src, crop, onChange }: { src: string; crop: Box; onChange: (crop: Box) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: string; startX: number; startY: number; start: Box } | null>(null);

  function begin(mode: string, event: ReactPointerEvent<HTMLElement>) {
    event.stopPropagation();
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag.current = { mode, startX: event.clientX, startY: event.clientY, start: crop };
  }

  function move(event: ReactPointerEvent<HTMLElement>) {
    const state = drag.current;
    const box = wrap.current?.getBoundingClientRect();
    if (!state || !box) return;
    const dx = (event.clientX - state.startX) / box.width;
    const dy = (event.clientY - state.startY) / box.height;
    const s = state.start;
    const min = 0.08;
    let { x, y, w, h } = s;
    if (state.mode === 'move') {
      x = Math.min(1 - w, Math.max(0, s.x + dx));
      y = Math.min(1 - h, Math.max(0, s.y + dy));
    } else {
      if (state.mode.includes('l')) {
        x = Math.min(s.x + s.w - min, Math.max(0, s.x + dx));
        w = s.x + s.w - x;
      }
      if (state.mode.includes('r')) w = Math.min(1 - s.x, Math.max(min, s.w + dx));
      if (state.mode.includes('t')) {
        y = Math.min(s.y + s.h - min, Math.max(0, s.y + dy));
        h = s.y + s.h - y;
      }
      if (state.mode.includes('b')) h = Math.min(1 - s.y, Math.max(min, s.h + dy));
    }
    onChange({ x, y, w, h });
  }

  const end = () => {
    drag.current = null;
  };

  return (
    <div className="crop-clip">
      <div className="crop-wrap" ref={wrap} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        <img src={src} alt="Page to crop" draggable={false} />
        <div
          className="crop-box"
          style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
          onPointerDown={(event) => begin('move', event)}>
          {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => (
            <span key={corner} className={`crop-handle ${corner}`} onPointerDown={(event) => begin(corner, event)} aria-hidden />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Live camera with a shutter. Uses the back camera on phones; asks for permission the first time. */
function CameraView({ count, onShot, onClose, onError }: { count: number; onShot: (src: string) => void; onClose: () => void; onError: (message: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let live = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      onError('This browser can’t open the camera. Pick photos instead.');
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false })
      .then((media) => {
        if (!live) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = media;
        if (video.current) {
          video.current.srcObject = media;
          void video.current.play().then(() => setReady(true));
        }
      })
      .catch((error: unknown) => {
        const name = error instanceof DOMException ? error.name : '';
        onError(name === 'NotAllowedError' ? 'Camera permission was refused. Allow it in the address bar, or pick photos instead.' : 'No camera found. Pick photos instead.');
      });
    return () => {
      live = false;
      stream?.getTracks().forEach((track) => track.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function shoot() {
    const element = video.current;
    if (!element || !element.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = element.videoWidth;
    canvas.height = element.videoHeight;
    canvas.getContext('2d')!.drawImage(element, 0, 0);
    onShot(canvas.toDataURL('image/jpeg', 0.92));
    setFlash(true);
    setTimeout(() => setFlash(false), 160);
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div className="camera-box">
        <video ref={video} playsInline muted />
        <span className="camera-guide" />
        {flash ? <span style={{ position: 'absolute', inset: 0, background: '#fff', opacity: 0.7 }} /> : null}
        <div className="camera-bar">
          <button type="button" className="shutter" aria-label="Take a photo of the page" disabled={!ready} onClick={shoot} />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
        <button type="button" className={`btn ${count ? 'btn-primary' : 'btn-ghost'}`} onClick={onClose}>
          {count ? `Done · ${count} ${count === 1 ? 'page' : 'pages'}` : 'Close camera'}
        </button>
      </div>
    </div>
  );
}
