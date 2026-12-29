/**
 * The large template preview (every page, zoom in and out) with "Use this template", and the
 * upgrade panel a Free or signed-out account sees when it uses a premium (Plus) template.
 */
import { Morph, CheckCircle2, Lock, LogIn, Maximize, Minus, Plus, RefreshCw, Sparkles, Star, X } from '~/components/icons/glyph';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';

import { PREMIUM_PERKS } from '@/lib/canvas/plan';
import { PLUS_ON_SALE } from '@/lib/plan';
import { templatePreviewDoc, type CanvasTemplate } from '@/lib/canvas/templates';

import { PageView } from './PageView';
import './templates.css';

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];

export function TemplatePreview({ tpl, locked, onClose, onUse }: { tpl: CanvasTemplate; locked: boolean; onClose: () => void; onUse: (tpl: CanvasTemplate) => void }) {
  const doc = templatePreviewDoc(tpl);
  const stage = useRef<HTMLDivElement>(null);
  const [stageW, setStageW] = useState(() => Math.min(window.innerWidth, 1400));
  const [stageH, setStageH] = useState(() => window.innerHeight - 150);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const ro = new ResizeObserver(() => {
      setStageW(node.clientWidth);
      setStageH(node.clientHeight);
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      else if (event.key === '+' || event.key === '=') setZoom((z) => ZOOMS.find((v) => v > z) ?? z);
      else if (event.key === '-') setZoom((z) => [...ZOOMS].reverse().find((v) => v < z) ?? z);
    };
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  // "Fit" shows a whole page in the window; zoom multiplies that.
  const fitW = Math.max(120, Math.min(stageW - 40, ((stageH - 70) * doc.w) / doc.h, 900));
  const width = Math.round(fitW * zoom);
  const zoomIn = () => setZoom((z) => ZOOMS.find((v) => v > z) ?? z);
  const zoomOut = () => setZoom((z) => [...ZOOMS].reverse().find((v) => v < z) ?? z);

  return createPortal(
    <div className="tp" role="dialog" aria-modal="true" aria-label={`Preview: ${tpl.label}`}>
      <div className="tp-top">
        <div className="tp-title">
          <b>{tpl.label}</b>
          <small>
            {tpl.category} · {Math.round(doc.w)} × {Math.round(doc.h)} mm{doc.pages.length > 1 ? ` · ${doc.pages.length} pages` : ''}
          </small>
        </div>
        {tpl.premium ? (
          <span className="tb-plus" style={{ position: 'static' }}>
            <Star size={11} fill="currentColor" /> PLUS
          </span>
        ) : null}
        <div className="tp-zoom" aria-label="Zoom">
          <button type="button" onClick={zoomOut} aria-label="Zoom out" title="Zoom out (−)">
            <Minus size={16} />
          </button>
          <button type="button" onClick={() => setZoom(1)} aria-label="Fit the page" title="Fit the page">
            {Math.round(zoom * 100)}%
          </button>
          <button type="button" onClick={zoomIn} aria-label="Zoom in" title="Zoom in (+)">
            <Plus size={16} />
          </button>
          <button type="button" onClick={() => setZoom(1)} aria-label="Fit" title="Fit">
            <Maximize size={15} />
          </button>
        </div>
        <button type="button" className="tp-close" onClick={onClose} aria-label="Close preview">
          <X size={20} />
        </button>
      </div>
      <div
        className="tp-stage"
        ref={stage}
        onWheel={(event) => {
          if (!event.ctrlKey && !event.metaKey) return;
          event.preventDefault();
          if (event.deltaY < 0) zoomIn();
          else zoomOut();
        }}>
        {doc.pages.map((_, i) => (
          <div key={i} className="tp-page">
            <PageView doc={doc} pageIndex={i} width={width} />
            {doc.pages.length > 1 ? (
              <small>
                Page {i + 1} of {doc.pages.length}
              </small>
            ) : null}
          </div>
        ))}
      </div>
      <div className="tp-bottom">
        <p className="tp-blurb">{tpl.blurb}. Every word, line and box can be changed in the editor; it prints black on white, sharp on the thermal printer.</p>
        <button type="button" className={`tp-use${locked ? ' locked' : ''}`} onClick={() => onUse(tpl)}>
          <Morph when={locked} on={Lock} off={Sparkles} size={16} /> {locked ? 'Use this template · Plus' : 'Use this template'}
        </button>
      </div>
    </div>,
    document.body,
  );
}

/**
 * `tpl` is a canvas template or any premium design (only its name and id are used); `next` is where
 * signing in returns to (a canvas template's preview by default); `noun` names what it is.
 */
export function UpgradePanel({
  tpl,
  signedIn,
  checking,
  note,
  onClose,
  onCheck,
  noun = 'template',
  next,
}: {
  tpl: { id: string; label: string };
  signedIn: boolean;
  checking: boolean;
  note: string;
  onClose: () => void;
  onCheck: () => void;
  noun?: string;
  next?: string;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return createPortal(
    <div className="tu-scrim" onClick={onClose}>
      <div className="tu" role="dialog" aria-modal="true" aria-label={`Premium ${noun}`} onClick={(event) => event.stopPropagation()}>
        <span className="tu-badge">
          <Star size={12} fill="currentColor" /> SEZNIK PLUS
        </span>
        <h2>
          “{tpl.label}” is a premium {noun}
        </h2>
        <p>
          You can preview every {noun} for free. Premium {noun}s open on the Plus and Business plans.
        </p>
        <ul>
          {PREMIUM_PERKS.map((perk) => (
            <li key={perk}>
              <CheckCircle2 size={17} /> <span>{perk}</span>
            </li>
          ))}
        </ul>
        {signedIn ? (
          <>
            <p className="tu-fine">Your account is on the Free plan. {PLUS_ON_SALE ? 'After upgrading, check again here.' : 'Plus is coming soon.'} <Link to="/account/plus">About Seznik Plus</Link></p>
            {note ? <p className="tu-fine" role="status">{note}</p> : null}
            <div className="tu-row">
              <button type="button" className="btn btn-primary" disabled={checking} onClick={onCheck}>
                <RefreshCw size={16} /> {checking ? 'Checking…' : 'I have upgraded, check again'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Not now
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="tu-fine">Sign in with your Seznik account so we can see your plan.</p>
            <div className="tu-row">
              <Link className="btn btn-primary" to={`/auth?next=${encodeURIComponent(next ?? `/canvas?preview=${tpl.id}`)}`}>
                <LogIn size={16} /> Sign in
              </Link>
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Not now
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
