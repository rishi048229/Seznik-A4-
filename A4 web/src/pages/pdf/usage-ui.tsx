import { Crown, Gauge, Sparkles, WifiOff } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { noun, resetText, usageLine, type ToolKind, type ToolUsage } from '@/lib/convert/usage';

import './pdf.css';

/**
 * The usage widgets of PDF & Convert (ring chip, meters, limit panel). Kept apart from parts.tsx so the
 * hub page can show them without loading pdf-lib and pdf.js.
 */

/* ------------------------------------------------------------------ usage */

function Ring({ fraction }: { fraction: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  const f = Math.max(0, Math.min(1, fraction));
  return (
    <svg className="ring" viewBox="0 0 22 22" aria-hidden>
      <circle cx="11" cy="11" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="3" />
      <circle
        cx="11"
        cy="11"
        r={r}
        fill="none"
        stroke={f < 0.15 ? 'var(--danger)' : 'var(--green)'}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${c * f} ${c}`}
        transform="rotate(-90 11 11)"
        style={{ transition: 'stroke-dasharray .5s' }}
      />
    </svg>
  );
}

/** "7 of 10 left today" with a ring, for the top of a tool page. */
export function UsageChip({ usage, kind }: { usage: ToolUsage | null; kind: ToolKind }) {
  if (!usage) return null;
  const c = usage[kind];
  return (
    <span className={`pdf-chip-usage${c.remaining === 0 ? ' out' : ''}`} title={usageLine(usage, kind)} aria-live="polite">
      <Ring fraction={c.limit ? c.remaining / c.limit : 0} />
      <span>
        <b>{c.remaining}</b> of {c.limit} {noun(kind, c.limit)} left today
      </span>
      {usage.offline ? (
        <span className="offline">
          <WifiOff size={13} /> offline
        </span>
      ) : null}
    </span>
  );
}

function Meter({ usage, kind, label }: { usage: ToolUsage; kind: ToolKind; label: string }) {
  const c = usage[kind];
  const used = c.limit ? c.used / c.limit : 1;
  const cls = c.remaining === 0 ? ' out' : c.remaining / Math.max(1, c.limit) < 0.25 ? ' low' : '';
  return (
    <div className="pdf-meter">
      <div className="pdf-meter-top">
        <span>{label}</span>
        <span>
          <b>{c.remaining}</b> of {c.limit} left
        </span>
      </div>
      <div className={`pdf-bar${cls}`} role="meter" aria-valuemin={0} aria-valuemax={c.limit} aria-valuenow={c.remaining} aria-label={`${label}: ${c.remaining} of ${c.limit} left today`}>
        <span style={{ width: `${Math.max(0, Math.min(100, 100 - used * 100))}%` }} />
      </div>
    </div>
  );
}

/** Both daily counters, for the hub. */
export function UsageMeter({ usage }: { usage: ToolUsage }) {
  return (
    <div className="card pdf-usage">
      <Meter usage={usage} kind="convert" label="Conversions today" />
      <Meter usage={usage} kind="pdf_save" label="Edited PDF saves today" />
      <div className="pdf-usage-plus">
        {usage.plan === 'free' ? (
          <>
            <Crown size={18} />
            <span>
              Plus gives <b>{usage.plus.convert}</b> conversions and <b>{usage.plus.pdf_save}</b> saves a day. {resetText(usage)}.
            </span>
          </>
        ) : (
          <>
            <Sparkles size={18} />
            <span>
              {usage.plan === 'business' ? 'Business' : 'Plus'} limits. {resetText(usage)}.
            </span>
          </>
        )}
        {usage.offline ? (
          <span>
            <WifiOff size={14} /> Offline: counted on this browser
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Shown instead of producing a file when today's limit is used up. */
export function LimitPanel({ kind, usage, message, onClose }: { kind: ToolKind; usage: ToolUsage; message: string; onClose: () => void }) {
  const c = usage[kind];
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="pdf-overlay" role="dialog" aria-modal="true" aria-labelledby="pdf-limit-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pdf-panel">
        <span className="big-ico sun">
          <Gauge size={30} />
        </span>
        <h2 id="pdf-limit-title">That’s today’s {noun(kind, 2)}</h2>
        <p>{message}. Your file is still here: it will be ready the moment the count resets, or right away with Plus.</p>
        <div className="pdf-stats">
          <div>
            <b>
              {c.used}/{c.limit}
            </b>
            used today
          </div>
          {usage.plan === 'free' ? (
            <div className="plus">
              <b>{usage.plus[kind]}</b>a day on Plus
            </div>
          ) : null}
          <div>
            <b>{Math.max(0, Math.round((usage.resetsAt - Date.now()) / 3_600_000))} h</b>until midnight IST
          </div>
        </div>
        {usage.plan === 'free' ? <p className="small">Upgrade to Seznik Plus in the phone app (Me → Plan). Plus also brings cloud sync, print from anywhere and the AI assistant.</p> : null}
        <div className="pdf-row">
          <button ref={close} type="button" className="btn btn-primary" onClick={onClose}>
            OK
          </button>
          <Link to="/profile" className="btn btn-ghost">
            <Crown size={16} /> See plans
          </Link>
        </div>
      </div>
    </div>
  );
}
