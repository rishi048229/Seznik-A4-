import { useState } from 'react';
import { Image as ImageIcon, Maximize2 } from '~/components/icons/glyph';

import { wrapPrintHtml } from '@/lib/documents/html';
import { formatCm, posterSourceWidthMm, SHEET_CONTENT_H_MM, SHEET_W_MM, sheetName, type PosterSize } from '@/lib/printables/poster';
import { ChoiceGrid, EditorPage, Group, PhotoInput, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';

import { posterHtml, posterLayout, type PosterLayout } from './posterHtml';
import { DropZone, isImageFile, readImage, type LoadedImage } from './shared';
import { StoryBox } from '~/components/icons/story/StoryIcon';

type Overlap = '5' | '10' | '15';

const SIZES: { value: PosterSize; label: string; hint: string }[] = [
  { value: '2', label: '2 × 2 sheets', hint: 'About A2' },
  { value: '3', label: '3 × 3 sheets', hint: 'About A1' },
  { value: '4', label: '4 × 4 sheets', hint: 'About A0' },
  { value: 'cm', label: 'Set the width', hint: 'In cm' },
];

const EMPTY_HTML = wrapPrintHtml('');

export function Poster() {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [size, setSize] = useStoredState<PosterSize>('poster.size', '2');
  const [widthCm, setWidthCm] = useStoredState<string>('poster.widthCm', '60');
  const [overlap, setOverlap] = useStoredState<Overlap>('poster.overlap', '10');
  const [rotate, setRotate] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose(files: File[]) {
    const file = files[0];
    if (!file) return;
    if (!isImageFile(file)) {
      setError('Pick a photo or picture file (JPG, PNG). For a PDF page, save that page as a picture first.');
      return;
    }
    setError(null);
    setSource(await readImage(file));
    setRotate(false);
  }

  const cm = Math.min(300, Math.max(10, Number(widthCm.replace(',', '.')) || 0));
  const overlapMm = Number(overlap);
  const sourceWidthMm = source
    ? posterSourceWidthMm({ width: source.width, height: source.height, size, widthCm: cm, rotate, overlapMm })
    : 0;
  const layout = source && sourceWidthMm > 0 ? posterLayout({ width: source.width, height: source.height, sourceWidthMm, rotate, overlapMm }) : null;
  const title = source ? source.name.replace(/\.[^.]+$/, '') || 'Poster' : 'Poster';

  const html =
    source && layout
      ? posterHtml({ dataUri: source.uri, width: source.width, height: source.height, sourceWidthMm, rotate, overlapMm, title })
      : EMPTY_HTML;

  return (
    <EditorPage
      title="Poster"
      caption="Print one picture large across several A4 sheets, then glue them together."
      html={html}
      fileName={`${title} poster`}
      kind="image"
      printOptions={{ keepScale: true }}
      canPrint={Boolean(layout)}
      emptyHint="Pick a picture to see the sheets.">
      {!source ? (
        <DropZone
          accept="image/*"
          onFiles={(files) => void choose(files)}
          icon={<Maximize2 size={28} />}
          title="Pick a picture"
          hint="A photo, drawing or chart. Or drop it here."
        />
      ) : (
        <Group>
          <div className="ps-file-row">
            <StoryBox className="ps-file-icon">
              <ImageIcon size={22} />
            </StoryBox>
            <div className="grow">
              <b>{source.name}</b>
              <span className="caption">
                {layout ? `Poster about ${formatCm(layout.planW)} wide × ${formatCm(layout.planH)} tall` : 'Reading…'}
              </span>
            </div>
          </div>
          <PhotoInput label="Change picture" onPick={(files) => void choose(files)} />
        </Group>
      )}
      {error ? <div className="notice">{error}</div> : null}

      {source && layout ? (
        <Group title={`${layout.sheets} A4 ${layout.sheets === 1 ? 'sheet' : 'sheets'} · ${layout.cols} across × ${layout.rows} down`}>
          <SheetMap source={source} sourceWidthMm={sourceWidthMm} rotate={rotate} overlapMm={overlapMm} layout={layout} />
          <p className="caption">
            Lay out the sheets by their names (A1, A2…). Glue each sheet over the next one, lining up the dashed lines. In the print dialog keep the scale at
            100%.
          </p>
        </Group>
      ) : null}

      <Group title="Poster size">
        <ChoiceGrid value={size} onChange={setSize} options={SIZES} />
        <p className="caption">{size === 'cm' ? 'Height follows the picture’s shape.' : 'Sheets across × down, at most.'}</p>
        {size === 'cm' ? (
          <TextField label="Width" hint="cm, 10–300" type="number" value={widthCm} onChange={(value) => setWidthCm(value.replace(/[^0-9.,]/g, ''))} />
        ) : null}
        <Toggle label="Turn sideways" checked={rotate} onChange={setRotate} />
      </Group>

      <Group title="Glue edge">
        <Segmented
          value={overlap}
          options={[
            { value: '5' as Overlap, label: '5 mm' },
            { value: '10' as Overlap, label: '10 mm' },
            { value: '15' as Overlap, label: '15 mm' },
          ]}
          onChange={setOverlap}
        />
        <p className="caption">Each sheet overlaps the next by this much, marked with a dashed line.</p>
      </Group>
    </EditorPage>
  );
}

/** The whole picture with its sheet grid on top. */
function SheetMap({
  source,
  sourceWidthMm,
  rotate,
  overlapMm,
  layout,
}: {
  source: LoadedImage;
  sourceWidthMm: number;
  rotate: boolean;
  overlapMm: number;
  layout: PosterLayout;
}) {
  const stepW = SHEET_W_MM - overlapMm;
  const stepH = SHEET_CONTENT_H_MM - overlapMm;
  const totalW = Math.max(layout.planW, (layout.cols - 1) * stepW + SHEET_W_MM);
  const totalH = Math.max(layout.planH, (layout.rows - 1) * stepH + SHEET_CONTENT_H_MM);
  const s = sourceWidthMm / source.width;
  const imageW = source.width * s;
  const imageH = source.height * s;
  const label = Math.min(totalW, totalH) * 0.05;
  return (
    <div className="ps-map">
      <svg viewBox={`0 0 ${totalW} ${totalH}`} style={{ display: 'block', width: '100%', height: 'auto' }} role="img" aria-label="Poster sheets">
        <g transform={rotate ? `translate(${imageH} 0) rotate(90)` : undefined}>
          <image href={source.uri} x={0} y={0} width={imageW} height={imageH} preserveAspectRatio="none" />
        </g>
        {Array.from({ length: layout.sheets }, (_, index) => {
          const row = Math.floor(index / layout.cols);
          const col = index % layout.cols;
          const x = col * stepW;
          const y = row * stepH;
          return (
            <g key={index}>
              <rect
                x={x}
                y={y}
                width={SHEET_W_MM}
                height={SHEET_CONTENT_H_MM}
                fill="none"
                stroke="rgba(201, 61, 38, 0.95)"
                strokeWidth={Math.max(1, totalW / 300)}
                strokeDasharray={`${totalW / 80} ${totalW / 120}`}
              />
              <rect x={x + 4} y={y + 4} width={label * 2.4} height={label * 1.5} rx={label * 0.3} fill="rgba(0, 0, 0, 0.66)" />
              <text x={x + 4 + label * 1.2} y={y + 4 + label * 1.05} fill="#fff" fontSize={label} fontWeight={700} textAnchor="middle">
                {sheetName(index, layout.cols)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
