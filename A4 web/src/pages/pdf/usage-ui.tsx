import { Crown, Gauge, LogIn, Sparkles, WifiOff } from '~/components/icons/glyph';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';

import { noun, resetText, usageLine, type ToolKind, type ToolUsage } from '@/lib/convert/usage';
import { asPlan, isPaid, PLAN_NAMES } from '@/lib/plan';
import { signInHref } from '~/lib/mcp/account';

import './pdf.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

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
        {!isPaid(usage.plan) ? (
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
              {PLAN_NAMES[asPlan(usage.plan)]} limits. {resetText(usage)}.
            </span>
          </>
        )}
        {usage.offline || usage.device ? (
          <span>
            <WifiOff size={14} /> {usage.offline ? 'Offline: counted in this browser' : 'Counted in this browser'}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** Shown instead of producing a file when today's limit is used up. The result stays on the page. */
export function LimitPanel({ kind, usage, message, onClose }: { kind: ToolKind; usage: ToolUsage; message: string; onClose: () => void }) {
  const c = usage[kind];
  const close = useRef<HTMLButtonElement>(null);
  const [openedAt] = useState(() => Date.now());
  useEffect(() => {
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const guest = !!usage.device;
  const free = !isPaid(usage.plan);
  return (
    <div className="pdf-overlay" role="dialog" aria-modal="true" aria-labelledby="pdf-limit-title" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pdf-panel">
        <StoryBox className="big-ico sun">
          <Gauge size={30} />
        </StoryBox>
        <h2 id="pdf-limit-title">That’s today’s {noun(kind, 2)}</h2>
        <p>
          {message.replace(/\.$/, '')}. Your file is still here: {guest ? 'sign in (free) and it is ready straight away, ' : ''}it will be ready the moment the count resets{free ? ', or right away with Plus' : ''}.
        </p>
        <div className="pdf-stats">
          <div>
            <b>
              {c.used}/{c.limit}
            </b>
            used today
          </div>
          {free ? (
            <div className="plus">
              <b>{usage.plus[kind]}</b>a day on Plus
            </div>
          ) : null}
          <div>
            <b>{Math.max(0, Math.round((usage.resetsAt - openedAt) / 3_600_000))} h</b>until midnight IST
          </div>
        </div>
        {guest ? <p className="small">You are not signed in, so this browser counts the free uses. A free Seznik account has its own daily numbers on every device; sign-in opens in a new tab and this page keeps your file.</p> : null}
        {free ? <p className="small">Seznik Plus gives {usage.plus[kind]} {noun(kind, 2)} a day, and keeps your phone and browsers in sync. Plus is coming soon.</p> : null}
        <div className="pdf-row">
          {guest ? (
            <a href={signInHref()} target="_blank" rel="noopener" className="btn btn-primary">
              <LogIn size={16} /> Sign in for more
            </a>
          ) : null}
          <button ref={close} type="button" className={`btn ${guest ? 'btn-ghost' : 'btn-primary'}`} onClick={onClose}>
            OK
          </button>
          {free ? (
            <Link to="/account/plus" className="btn btn-ghost" target="_blank">
              <Crown size={16} /> Plus gives {usage.plus[kind]} a day
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
