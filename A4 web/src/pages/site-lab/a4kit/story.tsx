/**
 * The watchable story: a video-like sequence of animated HTML scenes with play/pause and chapters.
 * Scenes are pure functions of the chapter clock t, so pausing really pauses and chapters can be jumped to.
 */
import { Baby, ChevronLeft, ChevronRight, GraduationCap, Landmark, Pause, Play, Scale, ShieldCheck, Store, type LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';

import { ease, seg, useStory } from './core';
import { Browser, FileIcon, Laptop, Phone, Printer } from './devices';
import { Doc, type DocKind } from './docs';
import { Assistant, CanvasEditor, ConverterApp, PdfEditor, RemoteQueue, WebSend } from './screens';
import './kit.css';

export interface Chapter {
  title: string;
  line: string;
  ms: number;
  scene: (t: number) => ReactNode;
}

/* ------------------------------------------------------------------ scenes */

function SceneConvert({ t }: { t: number }) {
  const fly = ease(seg(t, 0.03, 0.17));
  return (
    <div className="a4k-sc a4k-sc-convert">
      <div className="a4k-sc-files">
        {(['md', 'image', 'scan'] as const).map((k) => (
          <FileIcon key={k} kind={k} name />
        ))}
        <FileIcon
          kind="word"
          name
          className="a4k-sc-fly"
          style={{ '--fly': fly, opacity: 1 - seg(t, 0.15, 0.19) } as CSSProperties}
        />
      </div>
      <Phone className="a4k-sc-phone">
        <ConverterApp t={0.16 + t * 0.84} kind="word" />
      </Phone>
      <Printer className="a4k-sc-printer" model="lite" doc="letter" p={seg(t, 0.68, 0.97)} />
    </div>
  );
}

function SceneEdit({ t }: { t: number }) {
  return (
    <div className="a4k-sc a4k-sc-wide">
      <Browser url="seznik.in/studio/pdf" className="a4k-sc-browser">
        <PdfEditor t={t} />
      </Browser>
    </div>
  );
}

function SceneCanvas({ t }: { t: number }) {
  return (
    <div className="a4k-sc a4k-sc-wide">
      <Browser url="seznik.in/studio/canvas" className="a4k-sc-browser">
        <CanvasEditor t={t} />
      </Browser>
    </div>
  );
}

function SceneAnywhere({ t }: { t: number }) {
  const f = ease(seg(t, 0.2, 0.32));
  // quadratic curve from the laptop to the phone, in % of the stage
  const x = (1 - f) * (1 - f) * 33 + 2 * (1 - f) * f * 43 + f * f * 52;
  const y = (1 - f) * (1 - f) * 44 + 2 * (1 - f) * f * 4 + f * f * 30;
  return (
    <div className="a4k-sc a4k-sc-anywhere">
      <Laptop url="seznik.in/studio" className="a4k-sc-laptop">
        <WebSend t={t} />
      </Laptop>
      <span className="a4k-sc-city c1">Your laptop · Delhi</span>
      <span className="a4k-sc-city c2">The shop · Pune</span>
      {t > 0.19 && t < 0.34 ? <i className="a4k-sc-packet" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden /> : null}
      <Phone className="a4k-sc-phone">
        <RemoteQueue t={t} />
      </Phone>
      <Printer className="a4k-sc-printer" model="lite" doc="agreement" p={seg(t, 0.32, 0.78)} />
    </div>
  );
}

function SceneAI({ t }: { t: number }) {
  return (
    <div className="a4k-sc a4k-sc-ai">
      <Phone className="a4k-sc-phone">
        <Assistant t={t} />
      </Phone>
      <div className="a4k-sc-keys" aria-hidden>
        {['Claude', 'Gemini', 'ChatGPT'].map((k, i) => (
          <span key={k} className={i === 0 ? 'on' : ''}>
            {k}
          </span>
        ))}
        <small>Bring your own key · or connect over MCP</small>
      </div>
      <Printer className="a4k-sc-printer" model="hd" doc="letter" p={seg(t, 0.76, 0.97)} />
    </div>
  );
}

export const DESKS: { who: string; icon: LucideIcon; doc: DocKind; what: string }[] = [
  { who: 'Kids', icon: Baby, doc: 'worksheet', what: 'Worksheets' },
  { who: 'Students', icon: GraduationCap, doc: 'study', what: 'Study sheets' },
  { who: 'Advocates', icon: Scale, doc: 'affidavit', what: 'Affidavits' },
  { who: 'Government offices', icon: Landmark, doc: 'notice', what: 'Notices' },
  { who: 'Police stations', icon: ShieldCheck, doc: 'scan', what: 'Form copies' },
  { who: 'Shops', icon: Store, doc: 'bill', what: 'GST bills' },
];

function SceneDesks({ t }: { t: number }) {
  return (
    <div className="a4k-sc a4k-sc-desks">
      {DESKS.map((d, i) => {
        const p = ease(seg(t, 0.06 + i * 0.1, 0.3 + i * 0.1));
        return (
          <div key={d.who} className="a4k-desk" style={{ '--p': p } as CSSProperties}>
            <span className="a4k-desk-top">
              <d.icon size={14} aria-hidden />
              <b>{d.who}</b>
            </span>
            <span className="a4k-desk-slot">
              <Doc kind={d.doc} />
            </span>
            <small>{d.what}</small>
          </div>
        );
      })}
    </div>
  );
}

export const STORY: Chapter[] = [
  { title: 'Any file', line: 'A Word file becomes a clean PDF on your phone, and prints in seconds.', ms: 7000, scene: (t) => <SceneConvert t={t} /> },
  { title: 'Edit & sign', line: 'Highlight a clause, sign, stamp. Then print, right from the PDF editor.', ms: 8000, scene: (t) => <SceneEdit t={t} /> },
  { title: 'Canvas', line: 'Start from a premium template and make it yours on Canvas.', ms: 8000, scene: (t) => <SceneCanvas t={t} /> },
  { title: 'Anywhere', line: 'Send it from the website. The phone next to the printer prints it.', ms: 8000, scene: (t) => <SceneAnywhere t={t} /> },
  { title: 'Your AI', line: 'Ask your own Claude, Gemini or ChatGPT for the page. It writes it, you print it.', ms: 8000, scene: (t) => <SceneAI t={t} /> },
  { title: 'Every desk', line: 'From the classroom to the courtroom: one small printer, real A4 pages.', ms: 7000, scene: (t) => <SceneDesks t={t} /> },
];

const DURATIONS = STORY.map((c) => c.ms);

/* ------------------------------------------------------------------ player */

/** The player. `skin` picks one of the built-in looks; variations restyle it further under their own root. */
export function StoryPlayer({ skin = 'bright', className = '', label = 'Seznik A4 story' }: { skin?: 'bright' | 'film' | 'pro'; className?: string; label?: string }) {
  const s = useStory(DURATIONS);
  const ch = STORY[s.idx];
  return (
    <div ref={s.ref} className={`a4k a4k-player skin-${skin} ${s.playing ? 'is-playing' : 'is-paused'} ${className}`} role="region" aria-roledescription="video" aria-label={label}>
      <div className="a4k-stage">
        <div className="a4k-scene" key={s.idx}>
          {ch.scene(s.t)}
        </div>
        <span className="a4k-stage-tag" aria-hidden>
          <i /> {String(s.idx + 1).padStart(2, '0')} / {String(s.count).padStart(2, '0')} · {ch.title}
        </span>
        <button type="button" className="a4k-stage-hit" onClick={s.toggle} aria-label={s.playing ? 'Pause the story' : 'Play the story'} />
        <span className="a4k-bigplay" aria-hidden>
          {s.playing ? <Pause size={22} /> : <Play size={22} />}
        </span>
      </div>
      <div className="a4k-ctl">
        <div className="a4k-ctl-row">
          <button type="button" className="a4k-ctl-btn k-main" onClick={s.toggle} aria-label={s.playing ? 'Pause' : 'Play'}>
            {s.playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button type="button" className="a4k-ctl-btn" onClick={s.prev} aria-label="Previous chapter">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="a4k-ctl-btn" onClick={s.next} aria-label="Next chapter">
            <ChevronRight size={16} />
          </button>
          <p className="a4k-ctl-line" aria-live="polite">
            {ch.line}
          </p>
        </div>
        <div className="a4k-chaps" role="tablist" aria-label="Chapters">
          {STORY.map((c, i) => (
            <button
              key={c.title}
              type="button"
              role="tab"
              aria-selected={i === s.idx}
              className={`a4k-chap ${i === s.idx ? 'on' : ''} ${i < s.idx ? 'past' : ''}`}
              onClick={() => s.goTo(i)}>
              <span className="a4k-chap-bar">
                <i style={{ transform: `scaleX(${i < s.idx ? 1 : i === s.idx ? s.t : 0})` }} />
              </span>
              <small>{String(i + 1).padStart(2, '0')}</small>
              <b>{c.title}</b>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
