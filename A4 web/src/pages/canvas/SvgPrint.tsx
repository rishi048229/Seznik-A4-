/**
 * "Print an SVG": pick an .svg file, see it, choose its size on paper (its own size, a width in
 * mm / cm / in, as big as the page, or a sheet of sticker copies) and open it as a new A4 design.
 */
import { FileUp, PenTool } from '~/components/icons/glyph';
import { useRef, useState } from 'react';

import { LENGTH_UNITS, fromUnit, importSvg, svgMarkup, type ImportedSvg, type LengthUnit } from '@/lib/canvas/svg';
import { makeSvg } from '@/lib/canvas/factory';
import { SVG_PRINT_WIDTHS, sizeLabel, svgPrintDoc, type SvgPrintSize } from '@/lib/canvas/svg-print';
import type { Doc } from '@/lib/canvas/types';

import { Seg } from './controls';
import { Modal } from './Dialogs';
import './templates.css';

type Choice = 'file' | 'fit' | 'tile' | 'custom' | `w${number}`;

export function SvgPrintDialog({ onClose, onOpen }: { onClose: () => void; onOpen: (doc: Doc) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ imported: ImportedSvg; name: string; preview: string } | null>(null);
  const [error, setError] = useState('');
  const [choice, setChoice] = useState<Choice>('w50');
  const [unit, setUnit] = useState<LengthUnit>('mm');
  const [custom, setCustom] = useState('50');
  const [over, setOver] = useState(false);

  async function read(f: File | undefined) {
    if (!f) return;
    setError('');
    try {
      if (f.size > 6_000_000) throw new Error('This SVG file is too big. Use one under 5 MB.');
      const imported = importSvg(await f.text());
      const el = makeSvg({ imported, w: 60 });
      const preview = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup(el, { w: 600, h: Math.round(600 / (imported.vb[2] / imported.vb[3])) }))}`;
      setFile({ imported, name: f.name.replace(/\.svg$/i, '') || 'SVG', preview });
      setChoice(imported.naturalMm ? 'file' : 'w50');
    } catch (e) {
      setFile(null);
      setError(e instanceof Error ? e.message : 'Could not read that file.');
    }
  }

  const aspect = file ? file.imported.vb[2] / file.imported.vb[3] : 1;
  const customMm = fromUnit(Number(custom) || 0, unit);
  const customOk = customMm >= 3 && customMm <= 200;

  function size(): SvgPrintSize | null {
    if (choice === 'file') return { kind: 'file' };
    if (choice === 'fit') return { kind: 'fit' };
    if (choice === 'tile') return customOk ? { kind: 'tile', mm: customMm } : null;
    if (choice === 'custom') return customOk ? { kind: 'width', mm: customMm } : null;
    return { kind: 'width', mm: Number(choice.slice(1)) };
  }
  const picked = size();

  return (
    <Modal title="Print an SVG" onClose={onClose}>
      {file ? (
        <>
          <div className="sp-art">
            <img src={file.preview} alt={file.name} />
          </div>
          <p className="cv-note">
            <b>{file.name}</b>
            {file.imported.naturalMm ? ` · drawn at ${sizeLabel(file.imported.naturalMm.w, file.imported.naturalMm.h)}` : ''} · {file.imported.colors.length} colour{file.imported.colors.length === 1 ? '' : 's'} · scripts and outside links removed
          </p>
          <div className="cv-field">
            <span className="cv-field-label">Size on paper</span>
            <div className="sp-sizes">
              {file.imported.naturalMm ? (
                <button type="button" className={`tb-chip${choice === 'file' ? ' on' : ''}`} onClick={() => setChoice('file')}>
                  Its own size · {sizeLabel(file.imported.naturalMm.w, file.imported.naturalMm.h)}
                </button>
              ) : null}
              {SVG_PRINT_WIDTHS.map((mm) => (
                <button key={mm} type="button" className={`tb-chip${choice === `w${mm}` ? ' on' : ''}`} onClick={() => setChoice(`w${mm}`)} title={sizeLabel(mm, mm / aspect)}>
                  {mm / 10} cm wide
                </button>
              ))}
              <button type="button" className={`tb-chip${choice === 'fit' ? ' on' : ''}`} onClick={() => setChoice('fit')}>
                As big as the page
              </button>
              <button type="button" className={`tb-chip${choice === 'custom' ? ' on' : ''}`} onClick={() => setChoice('custom')}>
                Exact width
              </button>
              <button type="button" className={`tb-chip${choice === 'tile' ? ' on' : ''}`} onClick={() => setChoice('tile')}>
                Stickers: fill the page
              </button>
            </div>
          </div>
          {choice === 'custom' || choice === 'tile' ? (
            <div className="sp-custom">
              <label className="cv-num">
                <span>{choice === 'tile' ? 'Each' : 'Width'}</span>
                <input type="number" inputMode="decimal" min={0} step={LENGTH_UNITS.find((u) => u.key === unit)?.step} value={custom} onChange={(event) => setCustom(event.target.value)} aria-label="Width" />
                <em>{unit}</em>
              </label>
              <Seg<LengthUnit> value={unit} label="Unit" options={LENGTH_UNITS.map((u) => ({ key: u.key, label: u.label }))} onChange={setUnit} />
              <span className="cv-note">{customOk ? sizeLabel(customMm, customMm / aspect) : 'From 3 to 200 mm'}</span>
            </div>
          ) : null}
          <div className="cv-row">
            <button type="button" className="btn btn-primary" disabled={!picked} onClick={() => picked && onOpen(svgPrintDoc(file.imported, picked, file.name))}>
              <PenTool size={16} /> Open on an A4 page
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => input.current?.click()}>
              Another file
            </button>
          </div>
          <p className="cv-note">In the editor you can still change the size in mm, cm or inches, recolour it, make it black only for the thermal printer, crop it or tile more copies.</p>
        </>
      ) : (
        <div
          className={`cv-drop${over ? ' over' : ''}`}
          onClick={() => input.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            void read(event.dataTransfer.files[0]);
          }}>
          <FileUp size={28} />
          <b>Choose or drop an .svg file</b>
          <span>Logos, stickers, line art, icons and cut files. It stays sharp at any size.</span>
        </div>
      )}
      {error ? (
        <p className="cv-note" role="alert" style={{ color: 'var(--danger, #c93d26)' }}>
          {error}
        </p>
      ) : null}
      <input
        ref={input}
        type="file"
        accept=".svg,image/svg+xml"
        hidden
        onChange={(event) => {
          void read(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    </Modal>
  );
}
