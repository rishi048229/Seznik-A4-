import { Heart, Minus, Plus, Sparkles, Trash2, WandSparkles } from '~/components/icons/glyph';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';

import { wrapPrintHtml } from '@/lib/documents/html';
import { MIRROR_EXPLAINER, STENCIL_PAPER_STEPS, stencilPreset, type StencilPaperPresetId } from '@/lib/tattoos/paper-presets';
import { PLACEMENTS, placementFor, sizeHint } from '@/lib/tattoos/placements';
import { EditorPage, Group, PageHead, Segmented, Toggle, useStoredState } from '~/components/ui';
import { loadImage, makeStencil, toCanvas } from '~/lib/stencil';
import {
  findTattoo,
  imageDataUri,
  maxCopies,
  removeCustomTattoo,
  tattooSheetHtml,
  tattooSrc,
  toggleFavorite,
  useCustomTattoos,
  useFavorites,
} from '~/lib/tattoos';
import { confirm } from '~/lib/dialog';
import { PresetPicker } from './tattoo-ui';
import './tattoo.css';

type Use = 'stencil' | 'temporary';
type Lines = 'drawn' | 'bold' | 'outline';

const STENCIL_STEPS = STENCIL_PAPER_STEPS;
const TEMPORARY_STEPS = [
  'Print on temporary tattoo transfer paper. The page is mirrored for you.',
  'Cut around the design, leaving a small border.',
  'Peel the clear film and press the design onto clean, dry skin.',
  'Hold a wet cloth on it for 30 seconds, then peel slowly.',
];

const processed = new Map<string, Promise<string>>();

/** Bold or outline lines, made in the browser with the same maths as the app's native stencil maker. */
function linesFor(id: string, src: string, lines: Lines) {
  if (lines === 'drawn') return imageDataUri(src);
  const key = `${id}:${lines}`;
  let pending = processed.get(key);
  if (!pending) {
    pending = loadImage(src).then((image) =>
      makeStencil(toCanvas(image), { mode: lines === 'bold' ? 'solid' : 'outline', detail: 3, thickness: lines === 'bold' ? 2 : 1, clean: true }).toDataURL('image/png')
    );
    processed.set(key, pending);
  }
  return pending;
}

/** One design, printed at true size: stencil or temporary tattoo, size on skin, lines, copies, mirror. */
export function TattooDetail() {
  const { id } = useParams();
  const mine = useCustomTattoos();
  const favorites = useFavorites();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const design = findTattoo(id, mine);
  const [use, setUse] = useState<Use>('stencil');
  // ?cm=9 from the library's quick print size.
  const [widthCm, setWidthCm] = useState(() => Math.min(19, Math.max(2, Math.round(Number(params.get('cm')) || 9))));
  const [presetId, setPresetId] = useStoredState<StencilPaperPresetId>('tattoo.preset', 'standard');
  const [count, setCount] = useState(1);
  const [lines, setLines] = useState<Lines>('drawn');
  // Mirror ON for stencil transfers (remembered: some papers need it off, see the test strip).
  const [mirrorStencil, setMirrorStencil] = useStoredState<boolean>('tattoo.mirror', true);
  const [cutLines, setCutLines] = useState(true);
  const [image, setImage] = useState<{ key: string; uri: string } | null>(null);
  const [error, setError] = useState('');

  const src = design ? tattooSrc(design) : '';
  const designId = design?.id;
  const key = `${designId}:${lines}`;
  useEffect(() => {
    if (!designId || !src) return;
    let live = true;
    setError('');
    linesFor(designId, src, lines)
      .then((uri) => {
        if (live) setImage({ key: `${designId}:${lines}`, uri });
      })
      .catch(() => {
        if (live) setError('Could not prepare this design. Try “As drawn”.');
      });
    return () => {
      live = false;
    };
  }, [designId, src, lines]);

  if (!design) {
    return (
      <>
        <PageHead title="Tattoo" back="/tattoos" />
        <div className="card empty">
          <Sparkles size={32} />
          <p>Design not found. Go back and pick another design.</p>
          <Link to="/tattoos" className="btn btn-primary">
            Browse flash
          </Link>
        </div>
      </>
    );
  }

  const fits = maxCopies(widthCm);
  const copies = Math.min(count, fits);
  const mirrored = use === 'temporary' ? true : mirrorStencil;
  const ready = image?.key === key;
  const html = ready
    ? tattooSheetHtml(design, image.uri, { widthCm, count: copies, cutLines, label: use === 'stencil', mirrored })
    : wrapPrintHtml('');
  const favorite = favorites.includes(design.id);
  const countOptions = [1, 2, 4, 6, 9].filter((value) => value === 1 || value <= fits).map((value) => ({ value: String(value), label: String(value) }));
  const steps = use === 'stencil' ? STENCIL_STEPS : TEMPORARY_STEPS;

  return (
    <EditorPage
      eyebrow={design.custom ? 'Your design' : `${design.category} flash`}
      title={design.name}
      caption={mirrored ? 'Mirrored on the page, as it will print.' : 'As it will print.'}
      back="/tattoos"
      html={html}
      fileName={`${design.name} · ${widthCm} cm`}
      kind="tattoo"
      printOptions={use === 'stencil' ? { density: stencilPreset(presetId).density, paper: 'tattoo' } : undefined}
      canPrint={ready}
      emptyHint={error || 'Preparing the lines…'}>
      <div className="glass-card" style={{ padding: 16, display: 'grid', gap: 12, justifyItems: 'center' }}>
        <div className="tattoo-hero-art">
          <img src={src} alt={design.name} style={mirrored ? { transform: 'scaleX(-1)' } : undefined} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn btn-ghost btn-sm fav-btn" aria-pressed={favorite} onClick={() => toggleFavorite(design.id)}>
            <Heart size={16} fill={favorite ? 'currentColor' : 'none'} /> {favorite ? 'Saved' : 'Save to Yours'}
          </button>
          <Link to={`/tattoo/stencil?design=${encodeURIComponent(design.id)}`} className="btn btn-ghost btn-sm">
            <WandSparkles size={16} /> Stencil maker
          </Link>
          {design.custom ? (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                void confirm({ title: 'Remove this design?', message: 'It is removed from this browser.', confirmLabel: 'Remove', cancelLabel: 'Keep', tone: 'danger' }).then((yes) => {
                  if (!yes) return;
                  removeCustomTattoo(design.id);
                  navigate('/tattoos');
                });
              }}>
              <Trash2 size={16} /> Remove
            </button>
          ) : null}
        </div>
      </div>

      <Group title="What are you printing?">
        <Segmented<Use>
          value={use}
          onChange={setUse}
          options={[
            { value: 'stencil', label: 'Stencil · for tattooing' },
            { value: 'temporary', label: 'Temporary · transfer paper' },
          ]}
        />
      </Group>

      <Group title="Size on skin">
        <div className="stepper">
          <button type="button" aria-label="Smaller" disabled={widthCm <= 2} onClick={() => setWidthCm((value) => Math.max(2, value - 1))}>
            <Minus size={18} />
          </button>
          <output aria-live="polite">{widthCm} cm wide</output>
          <button type="button" aria-label="Bigger" disabled={widthCm >= 19} onClick={() => setWidthCm((value) => Math.min(19, value + 1))}>
            <Plus size={18} />
          </button>
        </div>
        <div className="ink-places" role="group" aria-label="Placement">
          {PLACEMENTS.filter((place) => place.cm <= 19).map((place) => (
            <button key={place.id} type="button" aria-pressed={widthCm === place.cm} onClick={() => setWidthCm(place.cm)}>
              <b>{place.label}</b>
              <small>{place.cm} cm</small>
            </button>
          ))}
        </div>
        <p className="caption">
          {widthCm} × {widthCm} cm at most. The design keeps its shape. {sizeHint(placementFor(widthCm), widthCm)}. Bigger than 19 cm? Open it in the stencil maker to split it across sheets.
        </p>
      </Group>

      <Group title="Lines">
        <Segmented<Lines>
          value={lines}
          onChange={setLines}
          options={[
            { value: 'drawn', label: 'As drawn' },
            { value: 'bold', label: 'Bold · thicker' },
            { value: 'outline', label: 'Outline · edges only' },
          ]}
        />
        {lines !== 'drawn' ? <p className="caption">Made in this browser just before printing.</p> : null}
      </Group>

      <Group title="Copies on one A4">
        <Segmented value={String(copies)} onChange={(value) => setCount(Number(value))} options={countOptions} />
        <p className="caption">{fits === 1 ? 'At this size only one fits on a sheet.' : `Up to ${fits} fit at this size.`}</p>
      </Group>

      <Group title="Paper">
        {use === 'stencil' ? (
          <>
            <PresetPicker value={presetId} onChange={setPresetId} />
            <Toggle label="Mirror for transfer" checked={mirrorStencil} onChange={setMirrorStencil} />
            <p className="caption">{MIRROR_EXPLAINER}</p>
          </>
        ) : (
          <p className="caption">Temporary tattoos are always mirrored, so they read the right way on skin.</p>
        )}
        <Toggle label="Cut lines (a thin dashed box around each design)" checked={cutLines} onChange={setCutLines} />
      </Group>

      <Group title={use === 'stencil' ? 'Stencil transfer' : 'How to apply'}>
        <ol className="steps">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </Group>
    </EditorPage>
  );
}
