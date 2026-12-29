import { Camera, FileText, Image, Info, Map } from '~/components/icons/glyph';
import { useEffect, useMemo, useRef, useState } from 'react';

import { SHEET_CONTENT_H_MM, SHEET_W_MM, sheetName } from '@/lib/printables/poster';
import { Rise } from '~/components/studio/SectionCard';
import { EditorPage, Group, PageHead, Segmented, TextField, Toggle, useToast } from '~/components/ui';
import { renderPdfPage } from '~/lib/pdf-page';
import { planFitHtml, planLayout, planTilesHtml, type PlanInput } from '~/lib/plans';
import { fileToDataUri, imageSize } from '~/lib/print';
import { posterImageSvg } from '~/pages/personal/posterHtml';
import { StoryBox } from '~/components/icons/story/StoryIcon';

type SheetSize = 'own' | 'A0' | 'A1' | 'A2' | 'A3' | 'A4';
type Mode = 'tile' | 'fit';
type Scale = '50' | '100' | '200' | '500' | '0';
type Overlap = '5' | '10' | '15';

/** ISO sheet sizes, short × long side in mm. */
const SHEETS: Record<Exclude<SheetSize, 'own'>, [number, number]> = {
  A0: [841, 1189],
  A1: [594, 841],
  A2: [420, 594],
  A3: [297, 420],
  A4: [210, 297],
};

const SCALES: { value: Scale; label: string }[] = [
  { value: '50', label: '1:50' },
  { value: '100', label: '1:100' },
  { value: '200', label: '1:200' },
  { value: '500', label: '1:500' },
  { value: '0', label: 'Unknown' },
];

type Source = { name: string; file: File; pdf: boolean };
type Drawing = { dataUri: string; width: number; height: number; widthMm?: number; heightMm?: number; pageCount: number };

/**
 * Site plans to scale (the app's construction screen): a PDF page or a photo of a drawing, printed at
 * true size across A4 sheets to tape together, or fitted on one A4 with a title block and scale bar.
 */
export function Construction() {
  const [source, setSource] = useState<Source | null>(null);
  const [drawing, setDrawing] = useState<Drawing | null>(null);
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<Mode>('tile');
  const [sheet, setSheet] = useState<SheetSize>('A1');
  const [scale, setScale] = useState<Scale>('100');
  const [rotate, setRotate] = useState(false);
  const [overlap, setOverlap] = useState<Overlap>('10');
  const [north, setNorth] = useState(true);
  const [title, setTitle] = useState('');
  // The file and page that finished opening; until it matches what is picked, the drawing is still loading.
  const [opened, setOpened] = useState<{ source: Source; page: number } | null>(null);
  const loading = source !== null && !(opened?.source === source && opened.page === page);
  const [toast, showToast] = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!source) return;
    let live = true;
    const load = async (): Promise<Drawing> => {
      if (source.pdf) return renderPdfPage(source.file, page - 1);
      const dataUri = await fileToDataUri(source.file);
      return { dataUri, ...(await imageSize(dataUri)), pageCount: 1 };
    };
    load()
      .then((next) => {
        if (!live) return;
        setDrawing(next);
        // A PDF page bigger than A4 carries the drawing's real paper size; an A4 page is usually a shrunk copy.
        if (next.widthMm && Math.max(next.widthMm, next.heightMm ?? 0) > 300) setSheet('own');
      })
      .catch(() => {
        if (!live) return;
        showToast(source.pdf ? 'Could not open that PDF. Try another file.' : 'Could not open that picture.');
        setSource(null);
      })
      .finally(() => live && setOpened({ source, page }));
    return () => {
      live = false;
    };
  }, [source, page, showToast]);

  function choose(file: File | undefined) {
    if (!file) return;
    const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!pdf && !file.type.startsWith('image/')) {
      showToast('Pick a PDF or a picture (JPG, PNG). Export CAD drawings to PDF first.');
      return;
    }
    setDrawing(null);
    setPage(1);
    setRotate(false);
    setSheet('A1');
    setSource({ name: file.name, file, pdf });
  }

  const sourceWidthMm = useMemo(() => {
    if (!drawing) return 0;
    if (sheet === 'own') return drawing.widthMm ?? SHEETS.A1[1];
    const [short, long] = SHEETS[sheet];
    return drawing.width >= drawing.height ? long : short;
  }, [drawing, sheet]);

  const baseName = source?.name.replace(/\.[^.]+$/, '') ?? 'Plan';
  const input = useMemo<PlanInput | null>(
    () =>
      drawing
        ? {
            dataUri: drawing.dataUri,
            width: drawing.width,
            height: drawing.height,
            sourceWidthMm,
            rotate,
            overlapMm: Number(overlap),
            scale: Number(scale),
            title: title.trim() || baseName,
            north,
          }
        : null,
    [drawing, sourceWidthMm, rotate, overlap, scale, title, north, baseName],
  );
  const layout = input ? planLayout(input) : null;
  const html = useMemo(() => (input ? (mode === 'fit' ? planFitHtml(input) : planTilesHtml(input)) : ''), [input, mode]);

  function pick(element: HTMLInputElement) {
    const file = element.files?.[0];
    element.value = '';
    choose(file);
  }
  const pickers = (
    <>
      <input ref={fileInput} type="file" accept="application/pdf,image/*" hidden onChange={(event) => pick(event.target)} />
      <input ref={imageInput} type="file" accept="image/*" hidden onChange={(event) => pick(event.target)} />
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(event) => pick(event.target)} />
    </>
  );

  if (!source) {
    return (
      <>
        <PageHead eyebrow="Construction maps" title="Site plans" caption="Print big drawings at true size across A4 sheets, or fit them on one." />
        {pickers}
        <Rise className="pick-tiles">
          <button type="button" className="pick-tile" onClick={() => fileInput.current?.click()}>
            <StoryBox className="hub-tile-icon">
              <FileText size={26} />
            </StoryBox>
            <b>PDF or drawing</b>
            <span className="caption">CAD exports keep their real size</span>
          </button>
          <button type="button" className="pick-tile" onClick={() => imageInput.current?.click()}>
            <StoryBox className="hub-tile-icon">
              <Image size={26} />
            </StoryBox>
            <b>Photo of a plan</b>
            <span className="caption">From this device</span>
          </button>
          <button type="button" className="pick-tile" onClick={() => cameraInput.current?.click()}>
            <StoryBox className="hub-tile-icon">
              <Camera size={26} />
            </StoryBox>
            <b>Take a photo</b>
            <span className="caption">Shoot the plan flat, from above</span>
          </button>
        </Rise>
        <p className="honest-note" style={{ marginTop: 16 }}>
          <Info size={16} />
          <span>PDFs and pictures (JPG, PNG). DWG and other CAD files: export to PDF first. Everything stays in this browser.</span>
        </p>
        {toast}
      </>
    );
  }

  const sheets = mode === 'fit' ? 1 : layout?.sheets ?? 0;
  const caption = layout
    ? mode === 'fit'
      ? `1 A4 sheet · ${Number(scale) > 0 ? `scale 1:${Math.round(Number(scale) / layout.fitRatio)}` : `${Math.round(layout.fitRatio * 100)}% of the original`}`
      : `${sheets} A4 ${sheets === 1 ? 'sheet' : 'sheets'} (${layout.cols} across × ${layout.rows} down) · tape them by their names`
    : 'Working out the sheets…';

  return (
    <EditorPage
      eyebrow="Construction maps"
      title="Site plans"
      caption={caption}
      html={html || '<!DOCTYPE html><html><body></body></html>'}
      fileName={`${title.trim() || baseName} plan`}
      kind="document"
      official="government"
      printOptions={{ keepScale: mode === 'tile' }}
      canPrint={Boolean(html) && !loading}
      emptyHint={loading ? 'Opening the drawing…' : 'Pick a plan to see the sheets.'}>
      {pickers}
      <Group>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="file-mark">
            <Map size={20} />
          </span>
          <span className="grow" style={{ display: 'grid', minWidth: 0 }}>
            <b className="small" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {source.name}
            </b>
            <span className="caption">{layout ? `${Math.round(layout.planW)} × ${Math.round(layout.planH)} mm drawing` : 'Reading…'}</span>
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileInput.current?.click()}>
            Change
          </button>
        </div>
        <Segmented<Mode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'tile', label: 'True size · across A4 sheets' },
            { value: 'fit', label: 'Fit on one A4 · with scale bar' },
          ]}
        />
      </Group>

      {mode === 'tile' && input && layout ? (
        <Group title="How the sheets split">
          <TileMap input={input} cols={layout.cols} rows={layout.rows} planW={layout.planW} planH={layout.planH} overlap={Number(overlap)} />
          <p className="caption">Lay the sheets out by their names (A1, A2… then B1…). Overlap each edge on the dashed line, then tape.</p>
        </Group>
      ) : null}

      <Group title="Original drawing size">
        <Segmented<SheetSize>
          value={sheet}
          onChange={setSheet}
          options={[
            ...(drawing?.widthMm ? [{ value: 'own' as SheetSize, label: 'As in PDF' }] : []),
            ...(['A0', 'A1', 'A2', 'A3', 'A4'] as const).map((size) => ({ value: size as SheetSize, label: size })),
          ]}
        />
        <p className="caption">
          {drawing?.widthMm
            ? `This PDF page is ${Math.round(drawing.widthMm)} × ${Math.round(drawing.heightMm ?? 0)} mm.`
            : 'Pick the paper the plan was drawn on.'}
        </p>
      </Group>

      <Group title="Drawing scale">
        <Segmented<Scale> value={scale} onChange={setScale} options={SCALES} />
        <p className="caption">Written on the plan’s title block, e.g. 1:100.</p>
      </Group>

      <Group title="Layout">
        {drawing && drawing.pageCount > 1 ? (
          <div className="stepper">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              ‹
            </button>
            <output>
              Page {page} of {drawing.pageCount}
            </output>
            <button type="button" aria-label="Next page" disabled={page >= drawing.pageCount} onClick={() => setPage((value) => value + 1)}>
              ›
            </button>
          </div>
        ) : null}
        <Toggle label="Turn the plan sideways (fewer sheets for wide drawings)" checked={rotate} onChange={setRotate} />
        {mode === 'tile' ? (
          <Segmented<Overlap>
            label="Overlap between sheets"
            value={overlap}
            onChange={setOverlap}
            options={[
              { value: '5', label: '5 mm' },
              { value: '10', label: '10 mm' },
              { value: '15', label: '15 mm' },
            ]}
          />
        ) : (
          <Toggle label="North arrow in the title block" checked={north} onChange={setNorth} />
        )}
        <TextField label="Title" value={title} onChange={setTitle} placeholder={baseName} />
      </Group>
      {toast}
    </EditorPage>
  );
}

/** The drawing with the sheet grid over it, so people can see how it splits before printing. */
function TileMap({ input, cols, rows, planW, planH, overlap }: { input: PlanInput; cols: number; rows: number; planW: number; planH: number; overlap: number }) {
  const stepX = SHEET_W_MM - overlap;
  const stepY = SHEET_CONTENT_H_MM - overlap;
  const lines: string[] = [];
  for (let c = 1; c < cols; c += 1) lines.push(`<line x1="${c * stepX}" y1="0" x2="${c * stepX}" y2="${planH}" />`);
  for (let r = 1; r < rows; r += 1) lines.push(`<line x1="0" y1="${r * stepY}" x2="${planW}" y2="${r * stepY}" />`);
  const labels = Array.from({ length: cols * rows }, (_, index) => {
    const c = index % cols;
    const r = Math.floor(index / cols);
    const x = Math.min(planW, c * stepX + SHEET_W_MM / 2);
    const y = Math.min(planH, r * stepY + SHEET_CONTENT_H_MM / 2);
    return `<text x="${x}" y="${y}">${sheetName(index, cols)}</text>`;
  }).join('');
  const size = Math.max(planW, planH) / 28;
  const svg = `${posterImageSvg(input)}<g stroke="#007a36" stroke-width="${size / 8}" stroke-dasharray="${size / 2} ${size / 3}">${lines.join('')}</g><g fill="#005426" font-size="${size}" font-weight="800" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif">${labels}</g>`;
  return (
    <div className="tile-map">
      <svg viewBox={`0 0 ${planW} ${planH}`} style={{ display: 'block', width: '100%', maxHeight: 360 }} role="img" aria-label={`${cols} by ${rows} sheets`} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}
