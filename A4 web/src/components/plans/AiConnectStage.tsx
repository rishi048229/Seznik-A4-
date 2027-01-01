import { useEffect, useRef, useState } from 'react';

import { AI_SHOW_MS, SEZNIK_AI_ADDRESS, type AiGuideApp, type AiShow } from '@/lib/ai-guide';
import { Check } from '~/components/icons/glyph';
import { SeznikLogo } from '~/components/SeznikLogo';
import { AiMark } from './AiMark';
import './ai-connect-stage.css';

/** The pointer: it starts away from the button it sits in, comes to it and presses. */
const Hand = () => (
  <svg className="acs-hand" viewBox="0 0 24 24" width="26" height="26" aria-hidden>
    <path d="M5 2.5v17l4.6-4.3 2.9 6.3 3-1.4-2.9-6.2h6.3z" fill="#fff" stroke="#04140a" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

function Window({ app, show }: { app: AiGuideApp; show: AiShow }) {
  if (show.kind === 'term')
    return (
      <div className="acs-win is-term">
        <p>
          <b>&gt;</b> <span className="acs-type">{show.line}</span>
        </p>
        <p className="acs-late">
          <Check size={17} /> Done
        </p>
      </div>
    );
  if (show.kind === 'allow')
    return (
      <div className="acs-win is-allow">
        <SeznikLogo height={28} />
        <h5>Allow {app.name} to use Seznik?</h5>
        <p>Make pages, change them and print</p>
        <span className="acs-press">
          Allow
          <Hand />
        </span>
      </div>
    );
  if (show.kind === 'ask')
    return (
      <div className="acs-win is-ask">
        <p className="acs-bubble">
          <span className="acs-type">{show.say}</span>
        </p>
        <div className="acs-paper">
          <b>{show.makes}</b>
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    );
  return (
    <div className="acs-win">
      <div className="acs-bar">
        <i />
        <i />
        <i />
        {show.kind === 'open' ? (
          <span>
            <span className="acs-type">{show.bar}</span>
          </span>
        ) : null}
      </div>
      <div className="acs-body">
        <h5>
          <AiMark id={app.id} size={20} /> {show.title}
        </h5>
        {show.kind === 'paste' ? (
          <p className="acs-field">
            <span className="acs-type">{SEZNIK_AI_ADDRESS.replace('https://', '')}</span>
          </p>
        ) : (
          <p className="acs-rows">
            <i />
            <i />
          </p>
        )}
        <span className="acs-press">
          {show.button}
          <Hand />
        </span>
      </div>
    </div>
  );
}

/**
 * The step that is on, as a small moving picture over northern lights in the AI's colours. The line from the AI to
 * Seznik fills as the steps go by. It moves only while it is on screen; the next step starts when the bar is full.
 */
export function AiConnectStage({ app, step, playing, onPlay, onNext }: { app: AiGuideApp; step: number; playing: boolean; onPlay: (on: boolean) => void; onNext: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const eye = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.25 });
    eye.observe(ref.current);
    return () => eye.disconnect();
  }, []);
  const linked = app.shows.findIndex((s) => s.kind === 'allow');
  return (
    <div ref={ref} className={`acs is-${app.id} ${playing ? '' : 'is-still'} ${seen ? '' : 'is-away'}`} style={{ '--acs-time': `${AI_SHOW_MS}ms` } as React.CSSProperties}>
      <div className="acs-sky" aria-hidden>
        <i />
        <i />
        <i />
      </div>
      <div className="acs-link" aria-hidden>
        <span className="acs-ai">
          <AiMark id={app.id} size={34} />
        </span>
        <span className="acs-wire">
          <i style={{ transform: `scaleX(${Math.min(1, (step + 1) / (linked + 1))})` }} />
          {step >= linked ? (
            <b key={app.id}>
              <Check size={15} />
            </b>
          ) : null}
        </span>
        <SeznikLogo height={38} />
      </div>
      <div key={`${app.id}${step}`} className="acs-scene" aria-hidden>
        <Window app={app} show={app.shows[step]} />
      </div>
      <div className="acs-foot">
        <span className="acs-time" aria-hidden>
          {app.steps.map((s, i) => (
            <i key={s} className={i < step ? 'is-done' : undefined}>
              {i === step ? <b key={`${app.id}${step}`} onAnimationEnd={onNext} /> : null}
            </i>
          ))}
        </span>
        <button type="button" onClick={() => onPlay(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
    </div>
  );
}
