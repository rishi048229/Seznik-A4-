import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Camera, IdCard, RotateCw, Trash2, ZoomIn, ZoomOut } from '~/components/icons/glyph';

import {
  clampCrop,
  coverFactors,
  cropBox,
  DEFAULT_CROP,
  ID_CARD,
  idCardHtml,
  MAX_ZOOM,
  PHOTO_PRESETS,
  passportHtml,
  photoGrid,
  photoPlacements,
  type Crop,
  type PhotoPresetKey,
} from '@/lib/printables/id-photos';
import { wrapPrintHtml } from '@/lib/documents/html';
import { EditorPage, Group, PhotoInput, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';

import { DropZone, isImageFile, readImage, type LoadedImage } from './shared';

type Mode = 'passport' | 'idcard';
type CountKey = 'fill' | '4' | '6' | '8' | '12';
type Side = { photo: LoadedImage; rotation: number };

const EMPTY_HTML = wrapPrintHtml('');

export function IdPhotos() {
  const [mode, setMode] = useStoredState<Mode>('idphotos.mode', 'passport');

  // Passport photo
  const [photo, setPhoto] = useState<LoadedImage | null>(null);
  const [presetKey, setPresetKey] = useStoredState<PhotoPresetKey>('idphotos.preset', 'passport');
  const [customW, setCustomW] = useStoredState<string>('idphotos.customW', '35');
  const [customH, setCustomH] = useStoredState<string>('idphotos.customH', '45');
  const [count, setCount] = useStoredState<CountKey>('idphotos.count', 'fill');
  const [cutLines, setCutLines] = useStoredState<boolean>('idphotos.cutLines', true);
  const [crop, setCrop] = useState<Crop>(DEFAULT_CROP);

  // ID card copy
  const [front, setFront] = useState<Side | null>(null);
  const [back, setBack] = useState<Side | null>(null);
  const [twoSets, setTwoSets] = useStoredState<boolean>('idphotos.twoSets', false);
  const [guides, setGuides] = useStoredState<boolean>('idphotos.guides', true);

  const preset = PHOTO_PRESETS.find((item) => item.key === presetKey) ?? PHOTO_PRESETS[0];
  const w = presetKey === 'custom' ? clampSize(customW, 15, 100) : preset.w;
  const h = presetKey === 'custom' ? clampSize(customH, 15, 120) : preset.h;
  const grid = photoGrid(w, h);
  const total = photoPlacements(w, h, count === 'fill' ? 'fill' : Number(count)).total;
  const sides = [front, back].filter((side): side is Side => side != null);

  async function pickPassport(files: File[]) {
    const file = files.find(isImageFile);
    if (!file) return;
    setPhoto(await readImage(file));
    setCrop(DEFAULT_CROP);
  }

  async function pickSide(which: 'front' | 'back', file: File) {
    const next = { photo: await readImage(file), rotation: 0 };
    if (which === 'front') setFront(next);
    else setBack(next);
  }

  function turnSide(which: 'front' | 'back') {
    const turn = (side: Side | null) => (side ? { ...side, rotation: (side.rotation + 90) % 360 } : side);
    if (which === 'front') setFront(turn);
    else setBack(turn);
  }

  let html = EMPTY_HTML;
  let canPrint = false;
  let fileName = 'ID card copy';
  let caption = '';
  if (mode === 'passport' && photo) {
    html = passportHtml({
      dataUri: photo.uri,
      w,
      h,
      crop,
      imageAspect: photo.width / photo.height,
      count: count === 'fill' ? 'fill' : Number(count),
      cutLines,
    });
    canPrint = true;
    fileName = `${presetKey === 'custom' ? `${w} × ${h} mm` : preset.label} photos`;
    caption = `${total} photos · ${w} × ${h} mm each · one A4`;
  } else if (mode === 'idcard' && sides.length > 0) {
    html = idCardHtml({ sides: sides.map((side) => ({ dataUri: side.photo.uri, rotation: side.rotation })), sets: twoSets ? 2 : 1, guides });
    canPrint = true;
    caption = `${sides.length * (twoSets ? 2 : 1)} card images at true size (85.6 × 54 mm) · one A4`;
  }

  return (
    <EditorPage
      title="ID & passport photos"
      caption="Print passport photos at the exact size, or copy an ID card front and back."
      html={html}
      fileName={fileName}
      kind="image"
      official="id"
      canPrint={canPrint}
      emptyHint={mode === 'passport' ? 'Pick a photo to see the sheet.' : 'Add the front or back of the card.'}>
      <Group>
        <Segmented
          value={mode}
          options={[
            { value: 'passport', label: 'Passport photo' },
            { value: 'idcard', label: 'ID card copy' },
          ]}
          onChange={setMode}
        />
        {caption ? <p className="caption">{caption}</p> : null}
        <Link className="ps-link" to="/exam-photo">
          Need a JPEG for an exam or job form? Get the exact pixels and KB
        </Link>
      </Group>

      {mode === 'passport' ? (
        <>
          {!photo ? (
            <DropZone
              accept="image/*"
              onFiles={(files) => void pickPassport(files)}
              icon={<Camera size={28} />}
              title="Pick a photo"
              hint="A clear, front-facing photo against a plain wall. Or drop it here."
            />
          ) : (
            <Group title="Line the face up with the oval">
              <p className="caption">Drag to move. Use the slider or mouse wheel to zoom.</p>
              <CropFrame
                uri={photo.uri}
                imageAspect={photo.width / photo.height}
                frameAspect={w / h}
                crop={crop}
                onChange={setCrop}>
                <div className="ps-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setCrop(DEFAULT_CROP)}>
                    <RotateCw size={17} /> Reset
                  </button>
                  <PhotoInput label="Change photo" onPick={(files) => void pickPassport(files)} />
                </div>
              </CropFrame>
            </Group>
          )}

          <Group title="Photo size">
            <Segmented
              value={presetKey}
              options={PHOTO_PRESETS.map((item) => ({ value: item.key, label: item.key === 'custom' ? item.label : `${item.label} · ${item.hint}` }))}
              onChange={setPresetKey}
            />
            {presetKey === 'custom' ? (
              <div className="row">
                <TextField label="Width" hint="mm, 15–100" type="number" value={customW} onChange={setCustomW} />
                <TextField label="Height" hint="mm, 15–120" type="number" value={customH} onChange={setCustomH} />
              </div>
            ) : null}
          </Group>

          <Group title="How many">
            <Segmented
              value={count}
              options={[
                { value: 'fill' as CountKey, label: `Fill page (${grid.max})` },
                ...(['4', '6', '8', '12'] as const).map((value) => ({
                  value: value as CountKey,
                  label: Number(value) > grid.max ? `${value} (only ${grid.max} fit)` : value,
                })),
              ]}
              onChange={setCount}
            />
            <p className="caption">Up to {grid.max} fit on one A4 at this size.</p>
            <Toggle label="Cut lines around each photo" checked={cutLines} onChange={setCutLines} />
          </Group>
        </>
      ) : (
        <>
          <SideCard title="Front" side={front} onPick={(file) => void pickSide('front', file)} onTurn={() => turnSide('front')} onRemove={() => setFront(null)} />
          <SideCard title="Back" side={back} onPick={(file) => void pickSide('back', file)} onTurn={() => turnSide('back')} onRemove={() => setBack(null)} />
          <Group title="Options">
            <Toggle label="Print 2 sets (two copies of each side)" checked={twoSets} onChange={setTwoSets} />
            <Toggle label="Dashed cut guides" checked={guides} onChange={setGuides} />
          </Group>
        </>
      )}
    </EditorPage>
  );
}

function clampSize(text: string, min: number, max: number) {
  const value = Number(text.replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) return min;
  return Math.min(max, Math.max(min, Math.round(value * 10) / 10));
}

/**
 * The photo inside a frame of the print's shape. Drag to pan, wheel or slider to zoom.
 * The crop numbers are the same ones the printed tiles use (see Crop in id-photos.ts).
 */
function CropFrame({
  uri,
  imageAspect,
  frameAspect,
  crop,
  onChange,
  children,
}: {
  uri: string;
  imageAspect: number;
  frameAspect: number;
  crop: Crop;
  onChange: (crop: Crop) => void;
  /** Buttons under the slider, on the same edges as the frame. */
  children?: ReactNode;
}) {
  // As large as the card allows (never taller than 400px); everything inside is in fractions of the frame.
  const frameW = Math.round(Math.max(200, Math.min(320, 400 * frameAspect)));
  const { cw, ch } = coverFactors(imageAspect, frameAspect);
  const shown = clampCrop(crop, cw, ch);
  const box = cropBox(shown, cw, ch);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; w: number; h: number; from: Crop } | null>(null);

  // Latest values for the wheel listener, which is attached once.
  const latest = useRef({ shown, cw, ch, onChange });
  latest.current = { shown, cw, ch, onChange };

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { shown: current, cw: w, ch: h, onChange: change } = latest.current;
      const scale = current.scale * Math.exp(-event.deltaY * 0.0015);
      change(clampCrop({ ...current, scale }, w, h));
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, []);

  const setScale = (scale: number) => onChange(clampCrop({ ...shown, scale }, cw, ch));

  return (
    <div className="ps-crop-wrap" style={{ ['--crop-w' as string]: `${frameW}px` }}>
      <div
        ref={frameRef}
        className="ps-crop"
        style={{ aspectRatio: frameAspect }}
        aria-label="Photo crop. Drag to move."
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          const size = event.currentTarget.getBoundingClientRect();
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, w: size.width, h: size.height, from: shown };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId) return;
          const x = start.from.x + (event.clientX - start.x) / start.w;
          const y = start.from.y + (event.clientY - start.y) / start.h;
          onChange(clampCrop({ scale: start.from.scale, x, y }, cw, ch));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}>
        <img
          src={uri}
          alt=""
          draggable={false}
          style={{ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }}
        />
        <FaceGuide aspect={frameAspect} />
      </div>
      <div className="ps-zoom">
        <button type="button" aria-label="Zoom out" disabled={shown.scale <= 1} onClick={() => setScale(shown.scale - 0.1)}>
          <ZoomOut size={18} />
        </button>
        <input
          className="ps-range"
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={shown.scale}
          aria-label="Zoom"
          onChange={(event) => setScale(Number(event.target.value))}
        />
        <button type="button" aria-label="Zoom in" disabled={shown.scale >= MAX_ZOOM} onClick={() => setScale(shown.scale + 0.1)}>
          <ZoomIn size={18} />
        </button>
      </div>
      {children}
    </div>
  );
}

/** Where the face goes: centred, about two thirds of the photo's height. The mask keeps the oval bright over any photo. */
function FaceGuide({ aspect }: { aspect: number }) {
  const id = useId();
  const h = 100;
  const w = h * aspect;
  const ry = 33;
  const rx = Math.min(ry * 0.76, w * 0.42);
  const oval = { cx: w / 2, cy: 46, rx, ry };
  return (
    <svg className="ps-face" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <defs>
        <mask id={id}>
          <rect width={w} height={h} fill="#fff" />
          <ellipse {...oval} fill="#000" />
        </mask>
      </defs>
      <rect width={w} height={h} fill="#000" opacity={0.34} mask={`url(#${id})`} />
      <ellipse {...oval} fill="none" stroke="#04140b" strokeWidth={1.5} opacity={0.75} />
      <ellipse {...oval} fill="none" stroke="#fff" strokeWidth={0.75} />
    </svg>
  );
}

const CARD_ASPECT = ID_CARD.w / ID_CARD.h;

function SideCard({
  title,
  side,
  onPick,
  onTurn,
  onRemove,
}: {
  title: string;
  side: Side | null;
  onPick: (file: File) => void;
  onTurn: () => void;
  onRemove: () => void;
}) {
  const turned = side ? side.rotation % 180 !== 0 : false;
  return (
    <Group title={`${title} · 85.6 × 54 mm`}>
      <div className={`ps-card-side${side ? '' : ' empty'}`}>
        {side ? (
          <img
            src={side.photo.uri}
            alt={`${title} of the card`}
            style={{
              // Turned 90°, the image box swaps its sides so it still covers the card.
              width: turned ? `${100 / CARD_ASPECT}%` : '100%',
              height: turned ? `${100 * CARD_ASPECT}%` : '100%',
              transform: `translate(-50%, -50%) rotate(${side.rotation}deg)`,
            }}
          />
        ) : (
          <>
            <IdCard size={30} />
            Photo or scan of the {title.toLowerCase()}
          </>
        )}
      </div>
      <div className="ps-actions">
        {side ? (
          <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onTurn}>
              <RotateCw size={16} /> Turn
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove}>
              <Trash2 size={16} /> Remove
            </button>
          </>
        ) : null}
        <PhotoInput label={side ? 'Change' : `Add the ${title.toLowerCase()}`} onPick={([file]) => onPick(file)} />
      </div>
    </Group>
  );
}
