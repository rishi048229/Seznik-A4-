/**
 * "A day on paper": a watchable story built from animated HTML scenes. Auto-plays when on screen,
 * with play/pause, a scrubber and chapter pills. Reduced motion starts paused on a still frame.
 */
import { Pause, Play } from 'lucide-react';
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

import { STORY } from './content';
import { Fit } from './docs';
import { clamp, lerp, ph, seg, useOnScreen, usePlayer } from './engine';
import { useNarrow } from './kit';
import { AppFlow, fillFor, Phone, PrinterFeed } from './screens';

const BADGES: Record<string, (t: number) => string> = {
  court: () => 'Fits in the court bag',
  patrol: () => 'On battery · no socket',
  camp: (t) => `Certificate ${Math.round(lerp(9, 14, t))} of 40`,
  kids: () => 'Name added on top',
  hostel: () => 'Chapter 6 · 2 pages',
};

const fmt = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

function Scene({ index, t, narrow }: { index: number; t: number; narrow: boolean }) {
  const ch = STORY[index];
  const fade = Math.max(0.2, Math.min(seg(t, 0, 0.05), 1 - seg(t, 0.965, 1)));
  const paper = ph(t, 0.7, 0.99);
  const fill = ch.flow.mode === 'template' ? fillFor(ch.flow.doc, ch.flow.fields) : {};
  const zoom = 1 + t * 0.035;
  const badge = BADGES[ch.id]?.(t) ?? '';

  if (narrow) {
    return (
      <div className="st-set st-narrow" style={{ ['--acc' as string]: ch.accent }}>
        <div className="st-bg" />
        <div className="st-clock">{ch.time}</div>
        <div className="st-cast" style={{ opacity: fade, transform: `scale(${zoom})` }}>
          <div className="st-place">
            <span>{ch.place}</span>
            <small>{ch.who}</small>
          </div>
          <div className="st-phone-n">
            <Phone>
              <AppFlow flow={ch.flow} t={clamp(t * 1.05)} accent={ch.accent} />
            </Phone>
          </div>
          <div className="st-printer-n">
            <PrinterFeed p={paper} kind={ch.flow.doc} fill={fill} busy={t > 0.7} />
          </div>
          <span className="st-badge" style={{ opacity: seg(t, 0.72, 0.78) }}>
            {badge}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="st-set" style={{ ['--acc' as string]: ch.accent }}>
      <div className="st-bg" />
      <div className="st-clock">{ch.time}</div>
      <div className="st-cast" style={{ opacity: fade, transform: `scale(${zoom})` }}>
        <div className="st-place">
          <span>{ch.place}</span>
          <small>{ch.who}</small>
        </div>
        <div className="st-phone">
          <Phone>
            <AppFlow flow={ch.flow} t={clamp(t * 1.05)} accent={ch.accent} />
          </Phone>
        </div>
        <div className="st-link" style={{ opacity: seg(t, 0.64, 0.7) }}>
          <i style={{ transform: `scaleX(${ph(t, 0.64, 0.74)})` }} />
          <small>Bluetooth</small>
        </div>
        <div className="st-printer">
          <PrinterFeed p={paper} kind={ch.flow.doc} fill={fill} busy={t > 0.7} />
        </div>
        <span className="st-badge" style={{ opacity: seg(t, 0.72, 0.78) }}>
          {badge}
        </span>
        <p className="st-caption" style={{ opacity: seg(t, 0.06, 0.12) }}>
          {ch.caption}
        </p>
      </div>
    </div>
  );
}

export function StoryPlayer() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref, '0px');
  const narrow = useNarrow(760);
  const durs = STORY.map((c) => c.dur);
  const p = usePlayer(durs, on);
  const ch = STORY[p.index];

  const seekFrom = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    p.seek(clamp((e.clientX - r.left) / r.width) * p.total);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') p.seek(p.time + 2);
    if (e.key === 'ArrowLeft') p.seek(p.time - 2);
    if (e.key === ' ') {
      e.preventDefault();
      p.toggle();
    }
  };

  return (
    <div className="st" ref={ref} data-player>
      <div className="st-screen">
        <Fit w={narrow ? 400 : 960} h={narrow ? 600 : 540}>
          <Scene index={p.index} t={p.local} narrow={narrow} />
        </Fit>
        <button type="button" className={`st-big ${p.playing ? 'is-playing' : ''}`} onClick={p.toggle} aria-label={p.playing ? 'Pause story' : 'Play story'}>
          {p.playing ? <Pause size={22} /> : <Play size={22} />}
        </button>
      </div>
      {narrow ? <p className="st-caption-n">{ch.caption}</p> : null}

      <div className="st-controls">
        <button type="button" className="st-play" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
          {p.playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <div
          className="st-scrub"
          role="slider"
          tabIndex={0}
          aria-label="Story position"
          aria-valuemin={0}
          aria-valuemax={Math.round(p.total)}
          aria-valuenow={Math.round(p.time)}
          aria-valuetext={`${ch.place}, ${fmt(p.time)}`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFrom(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons) seekFrom(e);
          }}>
          {STORY.map((c, i) => (
            <span key={c.id} className="st-seg" style={{ flex: c.dur }}>
              <i style={{ transform: `scaleX(${i < p.index ? 1 : i === p.index ? p.local : 0})`, background: c.accent }} />
            </span>
          ))}
        </div>
        <span className="st-time">
          {fmt(p.time)} / {fmt(p.total)}
        </span>
      </div>

      <div className="st-pills" role="tablist" aria-label="Chapters">
        {STORY.map((c, i) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={i === p.index}
            data-chapter={i}
            className={`st-pill ${i === p.index ? 'on' : ''}`}
            style={{ ['--acc' as string]: c.accent }}
            onClick={() => p.goto(i)}>
            <small>{c.time}</small>
            <b>{c.place}</b>
          </button>
        ))}
      </div>
    </div>
  );
}
