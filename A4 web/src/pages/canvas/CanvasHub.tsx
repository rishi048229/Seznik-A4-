import { Copy, FilePlus2, Pencil, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { PageHead } from '~/components/ui';
import { deleteDoc, duplicateDoc, renameDoc, useCanvasIndex } from '~/lib/canvas-store';

import { PAGE_PRESETS } from '@/lib/canvas/pages';
import { sketchOf } from '@/lib/canvas/ops';
import { TEMPLATE_CATEGORIES, TEMPLATES } from '@/lib/canvas/templates';

import { Sketch } from './Sketch';
import './canvas.css';

function ago(time: number) {
  const mins = Math.round((Date.now() - time) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function CanvasHub() {
  const index = useCanvasIndex();
  const navigate = useNavigate();
  const [renaming, setRenaming] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [category, setCategory] = useState<string>('All');

  const templates = useMemo(
    () =>
      TEMPLATES.filter((template) => category === 'All' || template.category === category).map((template) => {
        const doc = template.build();
        return { template, doc, boxes: sketchOf(doc.pages[0]) };
      }),
    [category],
  );

  return (
    <div className="cv-hub">
      <PageHead title="Canvas" eyebrow="Design" caption="Lay out your own page — text, shapes, photos, stickers, flash and codes — then print it on A4." right={
        <Link to="/canvas/new" className="btn btn-primary btn-sm">
          <FilePlus2 size={16} /> Blank A4
        </Link>
      } />

      <section className="cv-hub-section">
        <h2>Start with a page size</h2>
        <div className="cv-rail" role="list">
          {PAGE_PRESETS.map((preset) => (
            <Link key={preset.id} role="listitem" to={`/canvas/new?preset=${preset.id}`} className="cv-rail-card card">
              <span className="cv-rail-art">
                <span style={{ aspectRatio: `${preset.w} / ${preset.h}` }} />
              </span>
              <b>{preset.label}</b>
              <small>
                {preset.w} × {preset.h} mm
              </small>
            </Link>
          ))}
        </div>
        <p className="cv-note">Any size from 20 to 420 mm works: change it in the editor.</p>
      </section>

      <section className="cv-hub-section">
        <h2>Recent designs</h2>
        {index === null ? (
          <p className="muted">Loading…</p>
        ) : index.length === 0 ? (
          <p className="muted">Nothing yet. Pick a page size or a template to begin; your designs are saved here in this browser.</p>
        ) : (
          <div className="cv-grid">
            {index.map((entry) => (
              <article key={entry.id} className="cv-design card">
                <Link to={`/canvas/${entry.id}`} className="cv-design-art" aria-label={`Open ${entry.name}`}>
                  <Sketch boxes={entry.sketch} bg={entry.bg} w={entry.w} h={entry.h} />
                </Link>
                <div className="cv-design-meta">
                  {renaming === entry.id ? (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void renameDoc(entry.id, draft.trim() || entry.name);
                        setRenaming(null);
                      }}>
                      <input className="input" autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => setRenaming(null)} aria-label="Design name" />
                    </form>
                  ) : (
                    <Link to={`/canvas/${entry.id}`}>
                      <b>{entry.name}</b>
                    </Link>
                  )}
                  <small>
                    {Math.round(entry.w)} × {Math.round(entry.h)} mm · {entry.pageCount} page{entry.pageCount === 1 ? '' : 's'} · {ago(entry.updatedAt)}
                  </small>
                </div>
                <div className="cv-design-actions">
                  <button type="button" className="icon-btn" aria-label="Rename" onClick={() => { setDraft(entry.name); setRenaming(entry.id); }}>
                    <Pencil size={15} />
                  </button>
                  <button type="button" className="icon-btn" aria-label="Duplicate" onClick={() => void duplicateDoc(entry.id)}>
                    <Copy size={15} />
                  </button>
                  {confirm === entry.id ? (
                    <button type="button" className="btn btn-sm cv-danger" onClick={() => { void deleteDoc(entry.id); setConfirm(null); }} onBlur={() => setConfirm(null)} autoFocus>
                      Delete?
                    </button>
                  ) : (
                    <button type="button" className="icon-btn" aria-label="Delete" onClick={() => setConfirm(entry.id)}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="cv-hub-section">
        <h2>Templates</h2>
        <div className="cv-chips" role="tablist" aria-label="Template category">
          {['All', ...TEMPLATE_CATEGORIES].map((name) => (
            <button key={name} type="button" role="tab" aria-selected={category === name} className={`pill${category === name ? ' on' : ''}`} onClick={() => setCategory(name)}>
              {name}
            </button>
          ))}
        </div>
        <div className="cv-grid templates">
          {templates.map(({ template, doc, boxes }) => (
            <button key={template.id} type="button" className="cv-design card cv-template" onClick={() => navigate(`/canvas/new?template=${template.id}`)}>
              <span className="cv-design-art">
                <Sketch boxes={boxes} bg={doc.pages[0].bg} w={doc.w} h={doc.h} />
              </span>
              <span className="cv-design-meta">
                <b>{template.label}</b>
                <small>{template.blurb}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
