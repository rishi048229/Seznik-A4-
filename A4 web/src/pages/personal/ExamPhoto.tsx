import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Camera, CircleCheck, Crop as CropIcon, Download, RefreshCw, RotateCw, Share2, Signature, ZoomIn, ZoomOut } from '~/components/icons/glyph';

import { clampExamCrop, CUSTOM_START, EXAM_PRESETS, fitProblem, kbRange, kbText, looksSoft, PRESETS_READ, presetsFor, specProblem, zoomLimits, type ExamKind, type ExamSpec } from '@/lib/exam-photo';
import { coverFactors, cropBox, DEFAULT_CROP, type Crop } from '@/lib/printables/id-photos';
import { Group, PageHead, PhotoInput, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';
import { Alert, showError, toast } from '~/lib/dialog';
import { closeExamImage, makeExamJpeg, openExamImage, type ExamImage } from '~/lib/exam-photo';

import { DropZone, isImageFile } from './shared';

/**
 * Photo and signature for exam and job forms (/exam-photo): the exact pixels and KB a form asks for, made in the
 * browser. The numbers on the result are read back from the finished file.
 */

type Typed = { w: string; h: string; minKb: string; maxKb: string };
type Made = { blob: Blob; url: string; width: number; height: number; padded: boolean; soft: boolean };

const typed = (s: ExamSpec): Typed => ({ w: String(s.w), h: String(s.h), minKb: String(s.minKb), maxKb: String(s.maxKb) });
const number = (text: string) => (text.trim() ? Number(text.replace(',', '.')) : NaN);

const NUMBERS: { key: keyof Typed; label: string }[] = [
  { key: 'w', label: 'Width (pixels)' },
  { key: 'h', label: 'Height (pixels)' },
  { key: 'minKb', label: 'Smallest KB' },
  { key: 'maxKb', label: 'Largest KB' },
];

export function ExamPhoto() {
  const [kind, setKind] = useStoredState<ExamKind>('examphoto.kind', 'photo');
  const [presetId, setPresetId] = useStoredState<string>('examphoto.preset', 'upsc');
  const [custom, setCustom] = useStoredState<Record<ExamKind, Typed>>('examphoto.custom', { photo: typed(CUSTOM_START.photo), signature: typed(CUSTOM_START.signature) });
  const [image, setImage] = useState<ExamImage | null>(null);
  const [crop, setCrop] = useState<Crop>(DEFAULT_CROP);
  const [clean, setClean] = useState(true);
  const [made, setMade] = useState<Made | null>(null);
  const [busy, setBusy] = useState(false);
  const work = useRef<HTMLDivElement>(null);

  // On a phone the crop is under the form: once it is on the page, bring it into view.
  useEffect(() => {
    if (image) work.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [image]);

  const preset = EXAM_PRESETS.find((p) => p.id === presetId && p[kind]);
  const mine = custom[kind];
  const spec: ExamSpec = preset?.[kind] ?? { w: number(mine.w), h: number(mine.h), minKb: number(mine.minKb || '0'), maxKb: number(mine.maxKb) };
  const problem = specProblem(spec);
  const aspect = problem ? CUSTOM_START[kind].w / CUSTOM_START[kind].h : spec.w / spec.h;
  const fileName = `${preset ? `${preset.id}-` : ''}${kind}-${spec.w}x${spec.h}.jpg`;

  function drop() {
    if (made) URL.revokeObjectURL(made.url);
    setMade(null);
  }

  function resetCrop() {
    setCrop(DEFAULT_CROP);
    drop();
  }

  function chooseKind(next: ExamKind) {
    if (next === kind) return;
    setKind(next);
    // A form with no upload of this kind (SSC and RRB take the photo live) gives way to the first that has one.
    if (presetId !== 'custom' && !EXAM_PRESETS.some((p) => p.id === presetId && p[next])) setPresetId(presetsFor(next)[0].id);
    closeExamImage(image);
    setImage(null);
    resetCrop();
  }

  /** Start the custom boxes from the form's numbers. */
  function editNumbers() {
    setCustom({ ...custom, [kind]: typed(spec) });
    setPresetId('custom');
    drop();
  }

  async function open(source: Blob | string, turn = false) {
    setBusy(true);
    try {
      const next = await openExamImage(source, turn);
      closeExamImage(image);
      setImage(next);
      resetCrop();
    } catch (error) {
      showError('Could not open this photo', error, 'Try another photo.');
    }
    setBusy(false);
  }

  const pick = (files: File[]) => {
    const file = files.find(isImageFile);
    if (file) void open(file);
  };

  async function make() {
    if (!image || problem) return;
    setBusy(true);
    try {
      const { result, noInk } = await makeExamJpeg(image, crop, kind, spec, kind === 'signature' && clean);
      if (result.ok) {
        const blob = new Blob([result.bytes as BlobPart], { type: 'image/jpeg' });
        setMade({ blob, url: URL.createObjectURL(blob), width: result.width, height: result.height, padded: result.padded, soft: looksSoft(spec, image, crop) });
        if (noInk) toast({ message: 'No signature was seen in the frame, so the picture was left as it is.', tone: 'warning' });
      } else Alert.alert('This size is not possible', fitProblem(spec, result));
    } catch (error) {
      showError('Could not make the file', error, 'Try another photo.');
    }
    setBusy(false);
  }

  function save() {
    if (!made) return;
    const link = document.createElement('a');
    link.href = made.url;
    link.download = fileName;
    link.click();
  }

  const shareable = made ? new File([made.blob], fileName, { type: 'image/jpeg' }) : null;
  const canShare = !!shareable && typeof navigator.canShare === 'function' && navigator.canShare({ files: [shareable] });

  return (
    <>
      <PageHead title="Exam form photo & signature" caption="A JPEG at the exact pixels and KB your exam or job form asks for." eyebrow="Photos" />
      <div className="editor ps-exam">
        <div className="editor-form fade-in">
          <Group title="Which form">
            <Segmented
              value={kind}
              options={[
                { value: 'photo', label: 'Photo' },
                { value: 'signature', label: 'Signature' },
              ]}
              onChange={chooseKind}
            />
            <div className="ps-chips" role="group" aria-label="Form">
              {[...presetsFor(kind), { id: 'custom', label: 'My own size' }].map((p) => (
                <button key={p.id} type="button" aria-pressed={preset ? preset.id === p.id : p.id === 'custom'} onClick={() => (setPresetId(p.id), resetCrop())}>
                  {p.label}
                </button>
              ))}
            </div>
            {preset ? (
              <div>
                <div className="ps-spec">
                  <b>
                    {spec.w} × {spec.h} pixels · {kbRange(spec)}
                  </b>
                  <button type="button" className="ps-link" onClick={editNumbers}>
                    Change
                  </button>
                </div>
                <p className="caption">{preset[kind]?.note}</p>
              </div>
            ) : (
              <>
                <div className="ps-numbers">
                  {NUMBERS.map((n) => (
                    <TextField key={n.key} label={n.label} type="number" value={mine[n.key]} onChange={(text) => (setCustom({ ...custom, [kind]: { ...mine, [n.key]: text } }), drop())} />
                  ))}
                </div>
                {problem ? (
                  <p className="small ps-danger" role="status">
                    {problem}
                  </p>
                ) : null}
              </>
            )}
            <p className="caption">
              Sizes change: check your own form’s notice before you upload.{' '}
              {preset ? (
                <a href={preset.source} target="_blank" rel="noreferrer">
                  Open the notice
                </a>
              ) : null}
            </p>
          </Group>
        </div>

        <div className="editor-preview fade-in" ref={work}>
          {!image ? (
            <DropZone
              accept="image/*"
              onFiles={pick}
              icon={kind === 'photo' ? <Camera size={28} /> : <Signature size={28} />}
              title={busy ? 'Opening…' : kind === 'photo' ? 'Pick a photo' : 'Pick a photo of the signature'}
              hint={kind === 'photo' ? 'Recent and front-facing, against a plain white wall. Or drop it here.' : 'Black ink on plain white paper, in good light. Or drop it here.'}
            />
          ) : made ? (
            <div className="ps-made">
              <div className="ps-made-head" role="status">
                <CircleCheck size={24} />
                <div>
                  <b>
                    {made.width} × {made.height} pixels · {kbText(made.blob.size)}
                  </b>
                  <p className="caption">JPEG, {made.blob.size.toLocaleString('en-IN')} bytes, measured from the finished file</p>
                </div>
              </div>
              <img src={made.url} alt={`Finished ${kind}`} />
              {made.padded ? <p className="caption">The picture alone was under {spec.minKb} KB, so blank filler was added to the file. The picture is not changed.</p> : null}
              {made.soft ? <p className="caption">The part you chose is small, so it may look soft. A closer photo will be sharper.</p> : null}
              <div className="ps-actions">
                <button type="button" className="btn btn-primary" onClick={save}>
                  <Download size={18} /> Save JPEG
                </button>
                {canShare ? (
                  <button type="button" className="btn btn-ghost" onClick={() => void navigator.share({ files: [shareable] }).catch(() => undefined)}>
                    <Share2 size={18} /> Share
                  </button>
                ) : null}
                <button type="button" className="btn btn-ghost" onClick={drop}>
                  <CropIcon size={18} /> Adjust
                </button>
              </div>
            </div>
          ) : (
            <div className="ps-made">
              <p className="caption">{kind === 'photo' ? 'Line the face up with the oval. Drag to move, use the slider or mouse wheel to zoom.' : 'Fill the frame with the signature. Drag to move, use the slider or mouse wheel to zoom.'}</p>
              <ExamCrop image={image} kind={kind} frameAspect={aspect} crop={crop} onChange={setCrop}>
                <div className="ps-actions ps-three">
                  <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void open(image.url, true)}>
                    <RotateCw size={17} /> Turn
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={resetCrop}>
                    <RefreshCw size={17} /> Reset
                  </button>
                  <PhotoInput label="Change" onPick={pick} />
                </div>
              </ExamCrop>
              {kind === 'signature' ? <Toggle label="Dark ink on white (removes shadows and paper colour)" checked={clean} onChange={setClean} /> : null}
              <button type="button" className="btn btn-primary btn-block" disabled={busy || !!problem} onClick={() => void make()}>
                {busy ? 'Making…' : kind === 'photo' ? 'Make photo' : 'Make signature'}
              </button>
            </div>
          )}
        </div>
      </div>
      <p className="caption ps-exam-foot">
        {preset ? `These numbers are from the ${preset.from}, read on ${PRESETS_READ}. ` : ''}
        {kind === 'photo' ? 'SSC and Railway RRB take your photo live in the form, so they are under Signature only. ' : ''}
        Your photo never leaves this browser. To print passport photos on A4, use <Link to="/id-photos">ID & passport photos</Link>.
      </p>
    </>
  );
}

/** The photo inside a frame of the form's shape, as on ID photos. A signature may be zoomed out onto white. */
function ExamCrop({ image, kind, frameAspect, crop, onChange, children }: { image: ExamImage; kind: ExamKind; frameAspect: number; crop: Crop; onChange: (crop: Crop) => void; children?: ReactNode }) {
  const frameW = Math.round(Math.max(200, Math.min(460, 340 * frameAspect)));
  const imageAspect = image.width / image.height;
  const { cw, ch } = coverFactors(imageAspect, frameAspect);
  const limits = zoomLimits(kind, imageAspect, frameAspect);
  const shown = clampExamCrop(crop, cw, ch, limits);
  const box = cropBox(shown, cw, ch);
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; w: number; h: number; from: Crop } | null>(null);
  const zoomTo = (scale: number) => onChange(clampExamCrop({ ...shown, scale }, cw, ch, limits));

  // The newest zoom for the wheel listener, which is attached once (React's own wheel handler cannot stop the page scrolling).
  const wheel = useRef((_: number) => {});
  useEffect(() => {
    wheel.current = (by) => zoomTo(shown.scale * by);
  });
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      wheel.current(Math.exp(-event.deltaY * 0.0015));
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, []);

  // The slider moves in equal steps of "times bigger", so the far end is not jumpy.
  const span = Math.log(limits.max / limits.min);

  return (
    <div className="ps-crop-wrap" style={{ ['--crop-w' as string]: `${Math.max(frameW, 280)}px` }}>
      <div
        ref={frameRef}
        className="ps-crop ps-crop-white"
        style={{ aspectRatio: frameAspect, width: frameW, maxWidth: '100%', marginInline: 'auto' }}
        aria-label="Photo crop. Drag to move."
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          const size = event.currentTarget.getBoundingClientRect();
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, w: size.width, h: size.height, from: shown };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start || start.id !== event.pointerId) return;
          onChange(clampExamCrop({ scale: start.from.scale, x: start.from.x + (event.clientX - start.x) / start.w, y: start.from.y + (event.clientY - start.y) / start.h }, cw, ch, limits));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}>
        <img src={image.url} alt="" draggable={false} style={{ left: `${box.left * 100}%`, top: `${box.top * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }} />
        {kind === 'photo' ? <FaceGuide aspect={frameAspect} /> : null}
      </div>
      <div className="ps-zoom">
        <button type="button" aria-label="Zoom out" disabled={shown.scale <= limits.min} onClick={() => zoomTo(shown.scale / 1.1)}>
          <ZoomOut size={18} />
        </button>
        <input className="ps-range" type="range" min={0} max={1} step={0.005} value={Math.log(shown.scale / limits.min) / span} aria-label="Zoom" onChange={(event) => zoomTo(limits.min * Math.exp(Number(event.target.value) * span))} />
        <button type="button" aria-label="Zoom in" disabled={shown.scale >= limits.max} onClick={() => zoomTo(shown.scale * 1.1)}>
          <ZoomIn size={18} />
        </button>
      </div>
      {children}
    </div>
  );
}

/** Where the face goes: most forms ask for about three quarters of the photo. */
function FaceGuide({ aspect }: { aspect: number }) {
  const id = useId();
  const w = 100 * aspect;
  const ry = 36;
  const oval = { cx: w / 2, cy: 47, rx: Math.min(ry * 0.78, w * 0.42), ry };
  return (
    <svg className="ps-face" viewBox={`0 0 ${w} 100`} preserveAspectRatio="none" aria-hidden>
      <mask id={id}>
        <rect width={w} height={100} fill="#fff" />
        <ellipse {...oval} fill="#000" />
      </mask>
      <rect width={w} height={100} fill="#000" opacity={0.3} mask={`url(#${id})`} />
      <ellipse {...oval} fill="none" stroke="#04140b" strokeWidth={1.5} opacity={0.75} />
      <ellipse {...oval} fill="none" stroke="#fff" strokeWidth={0.75} />
    </svg>
  );
}
