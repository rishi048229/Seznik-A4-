import { Copy, FilePlus2, PenTool, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { PageHead } from '~/components/ui';
import { deleteDoc, duplicateDoc, renameDoc, saveDoc, useCanvasIndex } from '~/lib/canvas-store';
import { syncController, useSync } from '~/lib/sync/manager';

import { PAGE_PRESETS } from '@/lib/canvas/pages';
import { canUsePremium } from '@/lib/canvas/plan';
import { templateById, type CanvasTemplate } from '@/lib/canvas/templates';

import { Sketch } from './Sketch';
import { SvgPrintDialog } from './SvgPrint';
import { TemplateBrowser } from './TemplateBrowser';
import { TemplatePreview, UpgradePanel } from './TemplatePreview';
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
  const [search, setSearch] = useSearchParams();
  const sync = useSync();
  const signedIn = sync.configured && sync.mode === 'cloud' && !!sync.user;
  const premiumOk = canUsePremium(sync.user?.plan);
  // ?preview=<id> opens a template's preview (a premium link on a Free account lands here); ?svg=1 opens "Print an SVG".
  const previewing = templateById(search.get('preview'));
  const [upgradeFor, setUpgradeFor] = useState<CanvasTemplate | null>(null);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('');
  const svgOpen = search.get('svg') === '1';

  const setParam = (key: string, value: string | null) =>
    setSearch(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );

  function startTemplate(tpl: CanvasTemplate) {
    if (tpl.premium && !premiumOk) {
      setNote('');
      setUpgradeFor(tpl);
      return;
    }
    navigate(`/canvas/new?template=${tpl.id}`);
  }

  async function checkPlan() {
    if (!upgradeFor || checking) return;
    setChecking(true);
    setNote('');
    try {
      // Refreshes the saved plan, so an upgrade made in the app shows up here.
      const me = await syncController().me();
      if (canUsePremium(me.plan)) navigate(`/canvas/new?template=${upgradeFor.id}`);
      else setNote('Still on the Free plan. It can take a minute after paying.');
    } catch {
      setNote('Could not check. Check your internet connection and try again.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="cv-hub">
      <PageHead title="Canvas" eyebrow="Design" caption="Lay out your own page — text, shapes, photos, stickers, flash and codes — then print it on A4." right={
        <span className="cv-row">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setParam('svg', '1')}>
            <PenTool size={16} /> Print an SVG
          </button>
          <Link to="/canvas/new" className="btn btn-primary btn-sm">
            <FilePlus2 size={16} /> Blank A4
          </Link>
        </span>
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

      <section className="cv-hub-section" id="templates">
        <h2>Templates</h2>
        <TemplateBrowser premiumOk={premiumOk} onPreview={(tpl) => setParam('preview', tpl.id)} onUse={startTemplate} />
      </section>

      {previewing ? <TemplatePreview tpl={previewing} locked={!!previewing.premium && !premiumOk} onClose={() => setParam('preview', null)} onUse={startTemplate} /> : null}
      {upgradeFor ? <UpgradePanel tpl={upgradeFor} signedIn={signedIn} checking={checking} note={note} onClose={() => setUpgradeFor(null)} onCheck={() => void checkPlan()} /> : null}
      {svgOpen ? (
        <SvgPrintDialog
          onClose={() => setParam('svg', null)}
          onOpen={(doc) => {
            void saveDoc(doc).then(() => navigate(`/canvas/${doc.id}`));
          }}
        />
      ) : null}
    </div>
  );
}
