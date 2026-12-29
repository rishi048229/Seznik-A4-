/**
 * Design pickers on the website: every entry shows the real document, rendered live from its own
 * renderer with sample details (src/lib/printables/template-previews.ts), not a drawn sketch.
 * Hover or the zoom button opens it large. Plus designs carry a badge; on a Free account choosing
 * one opens the preview with a lock and then the upgrade panel.
 */
import { Morph, Check, Lock, Star, X, ZoomIn } from '~/components/icons/glyph';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router';

import { canUsePremium } from '@/lib/canvas/plan';
import { previewDoc, type PreviewDoc, type PreviewKind } from '@/lib/printables/template-previews';
import { UpgradePanel } from '~/pages/canvas/TemplatePreview';
import { syncController, useSync } from '~/lib/sync/manager';

import './design-picker.css';

export type DesignOption<T extends string> = { value: T; label: string; hint?: string; tag?: string; premium?: boolean };

const PX_PER_MM = 96 / 25.4;
/** Thumbnail widths in px for tall pages and for wide ones (certificates, card and slip crops). */
const THUMB = { tall: 118, wide: 168 };

type Props<T extends string> = {
  kind: PreviewKind;
  options: readonly DesignOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Refines the preview, e.g. the id of the agreement being edited. */
  context?: string;
  label?: string;
};

export function DesignPicker<T extends string>({ kind, options, value, onChange, context, label }: Props<T>) {
  const sync = useSync();
  const location = useLocation();
  const signedIn = sync.configured && sync.mode === 'cloud' && !!sync.user;
  const premiumOk = canUsePremium(sync.user?.plan);
  const [previewing, setPreviewing] = useState<DesignOption<T> | null>(null);
  const [upgradeFor, setUpgradeFor] = useState<DesignOption<T> | null>(null);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState('');

  function choose(option: DesignOption<T>) {
    setPreviewing(null);
    if (option.premium && !premiumOk) {
      setNote('');
      setUpgradeFor(option);
      return;
    }
    onChange(option.value);
  }

  function checkPlan() {
    const option = upgradeFor;
    if (!option || checking) return;
    setChecking(true);
    setNote('');
    // Refreshes the saved plan, so an upgrade made in the app shows up here.
    syncController()
      .me()
      .then((me) => {
        setChecking(false);
        if (canUsePremium(me.plan)) {
          setUpgradeFor(null);
          onChange(option.value);
        } else {
          setNote('Still on the Free plan. Your account does not have Plus yet.');
        }
      })
      .catch(() => {
        setChecking(false);
        setNote('Could not check. Check your internet connection and try again.');
      });
  }

  return (
    <div className="field">
      {label ? <span>{label}</span> : null}
      <div className="dp-grid" role="radiogroup" aria-label={label ?? 'Design'}>
        {options.map((option) => {
          const selected = option.value === value;
          const locked = !!option.premium && !premiumOk;
          return (
            <div key={option.value} className={`dp-card${selected ? ' on' : ''}`}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                className="dp-art"
                aria-label={`${option.label}${option.hint ? `. ${option.hint}` : ''}${option.premium ? '. Plus design' : ''}`}
                onClick={() => (locked ? setPreviewing(option) : choose(option))}>
                <Thumb doc={previewDoc(kind, option.value, context)} />
                {option.premium ? (
                  <span className="dp-plus">
                    {locked ? <Lock size={10} /> : <Star size={10} fill="currentColor" />} PLUS
                  </span>
                ) : option.tag ? (
                  <span className="dp-tag">{option.tag}</span>
                ) : null}
                {selected ? (
                  <span className="dp-tick" aria-hidden>
                    <Check size={14} strokeWidth={3} />
                  </span>
                ) : null}
              </button>
              <button type="button" className="dp-zoom" aria-label={`Preview ${option.label} large`} title="Preview large" onClick={() => setPreviewing(option)}>
                <ZoomIn size={15} />
              </button>
              <b>{option.label}</b>
              {option.hint ? <small>{option.hint}</small> : null}
            </div>
          );
        })}
      </div>
      {previewing ? (
        <DesignPreview
          option={previewing}
          doc={previewDoc(kind, previewing.value, context)}
          selected={previewing.value === value}
          locked={!!previewing.premium && !premiumOk}
          onClose={() => setPreviewing(null)}
          onUse={choose}
        />
      ) : null}
      {upgradeFor ? (
        <UpgradePanel
          tpl={{ id: upgradeFor.value, label: upgradeFor.label }}
          noun="design"
          next={location.pathname}
          signedIn={signedIn}
          checking={checking}
          note={note}
          onClose={() => setUpgradeFor(null)}
          onCheck={checkPlan}
        />
      ) : null}
    </div>
  );
}

/** The top of the real document, laid out at print width and scaled down. Loads as it scrolls into view. */
export function Thumb({ doc, width }: { doc: PreviewDoc; width?: number }) {
  const w = doc.width * PX_PER_MM;
  const h = doc.height * PX_PER_MM;
  const thumbW = width ?? (doc.width > doc.height ? THUMB.wide : THUMB.tall);
  const scale = thumbW / w;
  return (
    <span className={`dp-paper${!width && doc.width > doc.height ? ' is-wide' : ''}`} style={{ width: thumbW, height: Math.round(h * scale) }}>
      <iframe
        title="Design preview"
        aria-hidden
        tabIndex={-1}
        loading="lazy"
        sandbox=""
        srcDoc={doc.html}
        style={{ width: w, height: h, transform: `scale(${scale})` }}
      />
    </span>
  );
}

function DesignPreview<T extends string>({
  option,
  doc,
  selected,
  locked,
  onClose,
  onUse,
}: {
  option: DesignOption<T>;
  doc: PreviewDoc;
  selected: boolean;
  locked: boolean;
  onClose: () => void;
  onUse: (option: DesignOption<T>) => void;
}) {
  const w = doc.width * PX_PER_MM;
  // One whole sheet fits the window (at most true size); longer documents scroll inside it, and
  // frames drawn on every printed page stay in place, as on paper.
  const height = (doc.width > doc.height ? 210 : 297) * PX_PER_MM;
  const [viewport, setViewport] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  const scale = Math.min(1, (viewport.w - 48) / w, (viewport.h - 170) / height);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return createPortal(
    <div className="dp-modal" role="dialog" aria-modal="true" aria-label={`Preview: ${option.label}`} onClick={onClose}>
      <div className="dp-top" onClick={(event) => event.stopPropagation()}>
        <div className="dp-title">
          <b>{option.label}</b>
          <small>{option.hint ? `${option.hint} · ` : ''}Sample details: yours go in their place</small>
        </div>
        {option.premium ? (
          <span className="dp-plus static">
            <Star size={11} fill="currentColor" /> PLUS
          </span>
        ) : null}
        <button type="button" className="dp-close" onClick={onClose} aria-label="Close preview">
          <X size={20} />
        </button>
      </div>
      <div className="dp-stage">
        <div className="dp-sheet" style={{ width: w * scale, height: height * scale }} onClick={(event) => event.stopPropagation()}>
          <iframe
            title={`${option.label} preview`}
            sandbox=""
            srcDoc={doc.html}
            style={{ width: w, height, transform: `scale(${scale})` }}
          />
        </div>
      </div>
      <div className="dp-bottom" onClick={(event) => event.stopPropagation()}>
        <button type="button" className={`btn btn-primary${locked ? ' dp-locked' : ''}`} onClick={() => (selected ? onClose() : onUse(option))}>
          <Morph when={locked} on={Lock} off={Check} size={16} /> {locked ? 'Use this design · Plus' : selected ? 'Chosen · close' : 'Use this design'}
        </button>
      </div>
    </div>,
    document.body,
  );
}
