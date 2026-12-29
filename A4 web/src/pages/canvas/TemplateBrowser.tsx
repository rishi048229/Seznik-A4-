/**
 * Canvas templates on the website: search, audience and category filters, a Premium filter, and a
 * grid of real page thumbnails (drawn as they scroll into view) with Plus badges, Preview and Use.
 */
import { Eye, Lock, Search, Star, X, ZoomIn } from '~/components/icons/glyph';
import { useState } from 'react';

import { AUDIENCES, TEMPLATE_CATEGORIES, filterTemplates, templatePreviewDoc, type Audience, type CanvasTemplate } from '@/lib/canvas/templates';

import { PageView } from './PageView';
import './templates.css';

const PAGE = 24;

export function TemplateBrowser({ premiumOk, onPreview, onUse }: { premiumOk: boolean; onPreview: (tpl: CanvasTemplate) => void; onUse: (tpl: CanvasTemplate) => void }) {
  const [query, setQuery] = useState('');
  const [audience, setAudience] = useState<Audience | ''>('');
  const [category, setCategory] = useState('All');
  const [premium, setPremium] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const list = filterTemplates({ query, audience, category, premium });
  const premiumCount = filterTemplates({ audience, category, premium: true, query }).length;
  const reset = (fn: () => void) => {
    fn();
    setShown(PAGE);
  };

  return (
    <div className="tb">
      <div className="tb-bar">
        <label className="tb-search">
          <Search size={17} />
          <input value={query} onChange={(event) => reset(() => setQuery(event.target.value))} placeholder="Search templates: notice, affidavit, certificate, timetable…" aria-label="Search templates" />
          {query ? (
            <button type="button" aria-label="Clear search" onClick={() => reset(() => setQuery(''))}>
              <X size={16} />
            </button>
          ) : null}
        </label>
        <button type="button" className={`tb-premium${premium ? ' on' : ''}`} aria-pressed={premium} onClick={() => reset(() => setPremium(!premium))}>
          <Star size={15} fill={premium ? 'currentColor' : 'none'} /> Premium only
        </button>
      </div>
      <div className="tb-row" role="group" aria-label="Who it is for">
        <span className="label">For</span>
        <button type="button" className={`tb-chip${audience === '' ? ' on' : ''}`} aria-pressed={audience === ''} onClick={() => reset(() => setAudience(''))}>
          Everyone
        </button>
        {AUDIENCES.map((a) => (
          <button key={a.key} type="button" className={`tb-chip${audience === a.key ? ' on' : ''}`} aria-pressed={audience === a.key} onClick={() => reset(() => setAudience(audience === a.key ? '' : a.key))}>
            {a.label}
          </button>
        ))}
      </div>
      <div className="tb-row" role="tablist" aria-label="Template category">
        <span className="label">Kind</span>
        {['All', ...TEMPLATE_CATEGORIES].map((name) => (
          <button key={name} type="button" role="tab" aria-selected={category === name} className={`tb-chip tab${category === name ? ' on' : ''}`} onClick={() => reset(() => setCategory(name))}>
            {name}
          </button>
        ))}
      </div>
      <p className="tb-count">
        {list.length} template{list.length === 1 ? '' : 's'}
        {!premium && premiumCount > 0 ? ` · ${premiumCount} premium` : ''}
        {premiumOk ? ' · your plan opens them all' : ' · preview any of them free'}
      </p>
      {list.length === 0 ? (
        <p className="tb-empty">No template matches. Try another word or clear a filter.</p>
      ) : (
        <div className="tb-grid">
          {list.slice(0, shown).map((tpl) => (
            <TemplateCard key={tpl.id} tpl={tpl} locked={!!tpl.premium && !premiumOk} onPreview={onPreview} onUse={onUse} />
          ))}
        </div>
      )}
      {list.length > shown ? (
        <button type="button" className="btn btn-ghost tb-more" onClick={() => setShown(shown + PAGE)}>
          Show more ({list.length - shown})
        </button>
      ) : null}
    </div>
  );
}

export function TemplateCard({ tpl, locked, onPreview, onUse }: { tpl: CanvasTemplate; locked: boolean; onPreview: (tpl: CanvasTemplate) => void; onUse: (tpl: CanvasTemplate) => void }) {
  const doc = templatePreviewDoc(tpl);
  // Fit the page in the 212 px tall art box (236 minus padding), at most 172 px wide.
  const width = Math.round(Math.min(172, (212 * doc.w) / doc.h));
  const audiences = tpl.audience.map((key) => AUDIENCES.find((a) => a.key === key)?.label ?? key);
  return (
    <article className="tb-card">
      <button type="button" className="tb-art" onClick={() => onPreview(tpl)} aria-label={`Preview ${tpl.label}`}>
        <PageView doc={doc} width={width} lazy />
        {tpl.premium ? (
          <span className="tb-plus">
            <Star size={10} fill="currentColor" /> PLUS
          </span>
        ) : null}
        {doc.pages.length > 1 ? <span className="tb-pages">{doc.pages.length} pages</span> : null}
        <span className="tb-hover">
          <span>
            <ZoomIn size={14} /> Preview
          </span>
        </span>
      </button>
      <div className="tb-meta">
        <b>{tpl.label}</b>
        <small>{tpl.blurb}</small>
      </div>
      <div className="tb-tags">
        {audiences.slice(0, 3).map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="tb-actions">
        <button type="button" className="tb-btn-ghost" onClick={() => onPreview(tpl)}>
          <Eye size={15} /> Preview
        </button>
        <button type="button" className="tb-btn-use" onClick={() => onUse(tpl)} title={locked ? 'A Plus template' : undefined}>
          {locked ? <Lock size={13} /> : null} Use
        </button>
      </div>
    </article>
  );
}
