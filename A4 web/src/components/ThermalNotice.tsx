import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CircleCheck, Clock, ShoppingBag } from '~/components/icons/glyph';
import { Link, useNavigate } from 'react-router';

import {
  afterNotice,
  noticeFor,
  OFFICIAL_LABELS,
  officialKindOf,
  parseNoticePrefs,
  resetNotices,
  THERMAL_NOTICE,
  THERMAL_NOTICE_KEY,
  type NoticePrefs,
  type OfficialHint,
  type OfficialKind,
  type OfficialMeta,
} from '@/lib/printer/thermal-notice';
import './thermal-notice.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/**
 * "Thermal prints fade" notice for the website (the phone app has the same one, src/components/thermal-notice.tsx).
 * Choices stay in this browser.
 *
 *   const notice = useThermalNotice();
 *   if (!(await notice.ask('legal'))) return;   // render {notice.element} somewhere
 */

const STORE_PATH = `/store/${THERMAL_NOTICE.productId}`;

function readPrefs(): NoticePrefs {
  try {
    return parseNoticePrefs(localStorage.getItem(THERMAL_NOTICE_KEY));
  } catch {
    return parseNoticePrefs(null);
  }
}

function writePrefs(prefs: NoticePrefs) {
  try {
    localStorage.setItem(THERMAL_NOTICE_KEY, JSON.stringify(prefs));
  } catch {
    // Blocked storage: the notice simply shows again next time.
  }
}

/** Settings: show every notice again. */
export function turnNoticesBackOn() {
  writePrefs(resetNotices(readPrefs()));
}

type Pending = { kind: OfficialKind | 'official' | null; mode: 'official' | 'first'; resolve: (print: boolean) => void };

export function useThermalNotice() {
  const [pending, setPending] = useState<Pending | null>(null);
  const [dontShow, setDontShow] = useState(false);
  const navigate = useNavigate();

  function ask(hint: OfficialHint, meta?: OfficialMeta | null): Promise<boolean> {
    const kind = officialKindOf(hint, meta);
    const mode = noticeFor(readPrefs(), kind);
    if (!mode) return Promise.resolve(true);
    setDontShow(false);
    return new Promise<boolean>((resolve) => setPending({ kind, mode, resolve }));
  }

  function answer(choice: 'print' | 'cancel' | 'buy') {
    const current = pending;
    if (!current) return;
    setPending(null);
    if (choice === 'print') {
      writePrefs(afterNotice(readPrefs(), current.mode === 'official' ? current.kind : null, current.mode === 'official' && dontShow));
      current.resolve(true);
      return;
    }
    current.resolve(false);
    if (choice === 'buy') navigate(STORE_PATH);
  }

  const element = pending ? (
    <NoticeModal pending={pending} dontShow={dontShow} onDontShow={setDontShow} onAnswer={answer} />
  ) : null;

  return { ask, element };
}

function NoticeModal({
  pending,
  dontShow,
  onDontShow,
  onAnswer,
}: {
  pending: Pending;
  dontShow: boolean;
  onDontShow: (value: boolean) => void;
  onAnswer: (choice: 'print' | 'cancel' | 'buy') => void;
}) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    card.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onAnswer('cancel');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onAnswer]);
  const first = pending.mode === 'first';
  // On <body>: print bars sit in transformed / sticky panels that would trap a fixed overlay.
  return createPortal(
    <div className="dlg-root tn-root">
      <div className="dlg-backdrop" onClick={() => onAnswer('cancel')} />
      <div ref={card} className="dlg-card tn-card" role="dialog" aria-modal="true" aria-labelledby="tn-title" tabIndex={-1}>
        <NoticeBody first={first} kind={pending.kind} />
        {!first ? (
          <label className="tn-check">
            <input type="checkbox" checked={dontShow} onChange={(event) => onDontShow(event.target.checked)} />
            <span>{THERMAL_NOTICE.dontShowLabel}</span>
          </label>
        ) : null}
        <div className="tn-actions">
          <button type="button" className="btn btn-primary btn-block" onClick={() => onAnswer('print')}>
            {first ? THERMAL_NOTICE.firstPrintLabel : THERMAL_NOTICE.printLabel}
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => onAnswer('buy')}>
            <ShoppingBag size={17} /> {THERMAL_NOTICE.buyLabel}
          </button>
          <button type="button" className="btn btn-ghost btn-sm tn-later" onClick={() => onAnswer('cancel')}>
            {THERMAL_NOTICE.cancelLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function NoticeBody({ first, kind }: { first: boolean; kind: OfficialKind | 'official' | null }) {
  return (
    <div className="tn-body">
      <StoryBox className="tn-icon" aria-hidden>
        <Clock size={26} />
      </StoryBox>
      {kind && !first ? <p className="tn-kind">{OFFICIAL_LABELS[kind]}</p> : null}
      <h2 id="tn-title" className="tn-title">
        {first ? THERMAL_NOTICE.firstTitle : THERMAL_NOTICE.title}
      </h2>
      <p className="tn-message">{first ? THERMAL_NOTICE.firstMessage : THERMAL_NOTICE.message}</p>
      <ul className="tn-tips">
        {THERMAL_NOTICE.tips.map((tip) => (
          <li key={tip}>
            <CircleCheck size={15} /> {tip}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The notice as a card, for printer help: the paper link and "show notices again". */
export function ThermalPaperCard() {
  const [reset, setReset] = useState(false);
  return (
    <div className="tn-inline">
      <NoticeBody first={false} kind={null} />
      <div className="tn-inline-actions">
        <Link to={STORE_PATH} className="btn btn-ghost btn-sm">
          <ShoppingBag size={16} /> {THERMAL_NOTICE.buyLabel}
        </Link>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={reset}
          onClick={() => {
            turnNoticesBackOn();
            setReset(true);
          }}>
          {reset ? 'Notices are on again' : 'Show print notices again'}
        </button>
      </div>
    </div>
  );
}
