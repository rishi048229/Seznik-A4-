import { Copy, FilePlus2, PenTool, Pencil, Trash2 } from '~/components/icons/glyph';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { StoryIcon } from '~/components/icons/story/StoryIcon';
import { PageHead } from '~/components/ui';
import { deleteDoc, duplicateDoc, renameDoc, saveDoc, useCanvasIndex } from '~/lib/canvas-store';
import { FreePlanNote } from '~/components/studio/FreePlanNote';
import { syncController, useSync } from '~/lib/sync/manager';

import { PAGE_PRESETS } from '@/lib/canvas/pages';
import { canUsePremium } from '@/lib/canvas/plan';
import { PROFESSION_KEY, PROFESSIONS, professionByKey, templatesFor } from '@/lib/canvas/professions';
import { templateById, type Audience, type CanvasTemplate } from '@/lib/canvas/templates';

import { Sketch } from './Sketch';
import { SvgPrintDialog } from './SvgPrint';
import { PickTabs } from '~/components/ToolPicker';

import { TemplateBrowser, TemplateCard } from './TemplateBrowser';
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

function readProfession(): Audience | '' {
  try {
    return professionByKey(localStorage.getItem(PROFESSION_KEY))?.key ?? '';
  } catch {
    return '';
  }
}

/** "I am a…": asked once, then that group's most useful templates come first. */
function ForYou({ premiumOk, onPreview, onUse }: { premiumOk: boolean; onPreview: (tpl: CanvasTemplate) => void; onUse: (tpl: CanvasTemplate) => void }) {
  const [who, setWho] = useState<Audience | ''>(readProfession);
  const [changing, setChanging] = useState(false);
  const pick = (key: Audience) => {
    setWho(key);
    setChanging(false);
    try {
      localStorage.setItem(PROFESSION_KEY, key);
    } catch {
      // Remembered for this visit.
    }
  };
  const chosen = professionByKey(who);
  if (!chosen || changing) {
    return (
      <section className="cv-hub-section">
        <h2>What do you make most? I am a…</h2>
        <div className="cv-who">
          {PROFESSIONS.map((p) => (
            <button key={p.key} type="button" className={`cv-who-card${p.key === who ? ' on' : ''}`} onClick={() => pick(p.key)}>
              <StoryIcon name={p.icon} size={40} align="start" />
              <b>{p.label}</b>
              <small>{p.hint}</small>
            </button>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className="cv-hub-section">
      <div className="cv-between">
        <h2>
          Top picks for {chosen.label === 'Something else' ? 'you' : `${chosen.label.toLowerCase().startsWith('a') ? 'an' : 'a'} ${chosen.label.toLowerCase()}`}
        </h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setChanging(true)}>
          Change
        </button>
      </div>
      <div className="tb-grid">
        {templatesFor(chosen.key, 8).map((tpl) => (
          <TemplateCard key={tpl.id} tpl={tpl} locked={!!tpl.premium && !premiumOk} onPreview={onPreview} onUse={onUse} />
        ))}
      </div>
    </section>
  );
}

type Tab = 'you' | 'all' | 'mine' | 'sizes';
const TABS: { id: Tab; title: string }[] = [
  { id: 'you', title: 'For you' },
  { id: 'all', title: 'All templates' },
  { id: 'mine', title: 'My designs' },
  { id: 'sizes', title: 'Page sizes' },
];

export function CanvasHub() {
  const [tab, setTab] = useState<Tab>(() => (location.hash === '#templates' ? 'all' : 'you'));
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
      else setNote('Still on Starter. Your account does not have Professional yet.');
    } catch {
      setNote('Could not check. Check your internet connection and try again.');
    }
    setChecking(false);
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

      <PickTabs tabs={TABS} value={tab} onChange={(id) => setTab(id as Tab)} />

      {tab === 'you' ? <ForYou premiumOk={premiumOk} onPreview={(tpl) => setParam('preview', tpl.id)} onUse={startTemplate} /> : null}

      {tab === 'sizes' ? (
      <section className="cv-hub-section">
        <h2>Start with a page size</h2>
        <div className="cv-rail cv-sizes" role="list">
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
      ) : null}

      {tab === 'mine' ? (
      <section className="cv-hub-section">
        <h2>Recent designs</h2>
        {index === null ? (
          <p className="muted">Loading…</p>
        ) : index.length === 0 ? (
          <>
          <p className="muted">Nothing yet. Pick a page size or a template to begin; {premiumOk ? 'your designs are saved here and synced to your account.' : 'your designs are saved here in this browser.'}</p>
            <FreePlanNote />
          </>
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
                      <input className="input" autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => event.key === 'Escape' && setRenaming(null)} onBlur={() => { if (draft.trim() && draft.trim() !== entry.name) void renameDoc(entry.id, draft); setRenaming(null); }} aria-label="Design name" />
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
      ) : null}

      {tab === 'all' ? (
      <section className="cv-hub-section" id="templates">
        <h2>Templates</h2>
        <TemplateBrowser premiumOk={premiumOk} onPreview={(tpl) => setParam('preview', tpl.id)} onUse={startTemplate} />
      </section>
      ) : null}

      {previewing ? <TemplatePreview tpl={previewing} locked={!!previewing.premium && !premiumOk} onClose={() => setParam('preview', null)} onUse={startTemplate} /> : null}
      {upgradeFor ? <UpgradePanel tpl={upgradeFor} signedIn={signedIn} checking={checking} note={note} onClose={() => setUpgradeFor(null)} onCheck={() => void checkPlan()} /> : null}
      {svgOpen ? (
        <SvgPrintDialog
          onClose={() => setParam('svg', null)}
          onOpen={(doc) => {
            const open = () => navigate(`/canvas/${doc.id}`);
            // A full storage still opens it (kept for this visit); the editor then says it is not saved.
            saveDoc(doc).then(open, open);
          }}
        />
      ) : null}
    </div>
  );
}
