/**
 * "The Story Reel": a short product film built from animated HTML scenes. Each chapter opens on a title card,
 * cuts to a close-up of the phone app, then to the printer feeding the page. Auto-plays when on screen, with
 * play/pause, a scrubber and chapter cards. Reduced motion starts paused on a meaningful still.
 */
import { Pause, Play } from 'lucide-react';
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

import { CHAPTERS, type Chapter, type SetId } from './content';
import { Fit } from './docs';
import { clamp, lerp, ph, seg, useOnScreen, usePlayer, win } from './engine';
import { useNarrow } from './kit';
import { AppFlow, fillFor, Phone, PrinterFeed } from './screens';

const fmt = (s: number) => `00:${String(Math.floor(s)).padStart(2, '0')}`;
const CUT = 0.6;

/* ------------------------------------------------------------ sets: each place drawn in CSS */

function SetPiece({ id }: { id: SetId }) {
  if (id === 'court')
    return (
      <div className="rl-set rl-court" aria-hidden>
        <div className="rl-court-wall" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="rl-col" style={{ left: `${4 + i * 17}%` }}>
            <i />
          </span>
        ))}
        <div className="rl-court-beam a" />
        <div className="rl-court-beam b" />
        <div className="rl-court-floor" />
        <div className="rl-court-plaque">Court Room 4</div>
        <div className="rl-dust" />
      </div>
    );
  if (id === 'night')
    return (
      <div className="rl-set rl-night" aria-hidden>
        <div className="rl-night-window">
          <span className="rl-moon" />
          <span className="rl-stars" />
          <i className="h" />
          <i className="v" />
        </div>
        <div className="rl-night-shelf">
          {[54, 70, 46, 62, 76, 50, 66, 58, 72, 44].map((h, i) => (
            <span key={i} style={{ height: h, background: ['#3b4a7a', '#7b5b3a', '#2e5e5a', '#6a3b4f', '#4a4f6a'][i % 5] }} />
          ))}
        </div>
        <div className="rl-night-lamp" />
        <div className="rl-night-desk" />
      </div>
    );
  if (id === 'patrol')
    return (
      <div className="rl-set rl-patrol" aria-hidden>
        <div className="rl-sun" />
        <div className="rl-skyline">
          {[90, 140, 70, 180, 120, 60, 150, 100, 200, 80, 130, 110, 160, 70].map((h, i) => (
            <span key={i} style={{ height: h }} />
          ))}
        </div>
        <div className="rl-road">
          <i />
        </div>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="rl-lamp" style={{ left: `${8 + i * 9}%`, height: `${46 - i * 8}%`, opacity: 1 - i * 0.15 }} />
        ))}
        <div className="rl-barrier" />
      </div>
    );
  return (
    <div className="rl-set rl-morning" aria-hidden>
      <div className="rl-morning-window" />
      <div className="rl-rays" />
      <div className="rl-table" />
      <div className="rl-crayons">
        {['#ff6b4a', '#ffc53d', '#3fa7ff', '#36b37e', '#a26bff'].map((c, i) => (
          <span key={c} style={{ background: c, transform: `rotate(${-18 + i * 9}deg)`, left: i * 16 }} />
        ))}
      </div>
      <div className="rl-cup" />
    </div>
  );
}

/* ------------------------------------------------------------ one chapter as a film */

function Scene({ ch, index, t, narrow }: { ch: Chapter; index: number; t: number; narrow: boolean }) {
  const shotB = t >= CUT;
  const appT = shotB ? lerp(0.66, 1, seg(t, CUT, 0.97)) : lerp(0, 0.66, seg(t, 0.13, CUT));
  const paper = ph(t, 0.63, 0.97);
  const fill = ch.flow.mode === 'template' ? fillFor(ch.flow.doc, ch.flow.fields) : {};
  const title = 1 - seg(t, 0.1, 0.15);
  const dip = seg(t, 0.975, 1);
  const flash = shotB ? 1 - seg(t, CUT, CUT + 0.025) : 0;
  const a = seg(t, 0.1, CUT);
  const b = seg(t, CUT, 1);
  const setStyle = shotB
    ? { transform: `scale(${1.06 - b * 0.04}) translateX(${lerp(-10, 6, b)}px)`, filter: 'blur(1.2px) brightness(0.78)' }
    : { transform: `scale(${1.2 + a * 0.05}) translateX(${lerp(14, -10, a)}px)`, filter: 'blur(3px) brightness(0.62)' };
  const printerName = ch.printer === 'a4-hd' ? 'A4 HD' : 'A4 Lite';
  const sub0 = win(t, 0.17, 0.56, 0.025);
  const sub1 = win(t, 0.65, 0.975, 0.025);

  return (
    <div className={`rl-frame ${narrow ? 'is-narrow' : ''}`} style={{ ['--acc' as string]: ch.accent }}>
      <div className="rl-set-cam" style={setStyle}>
        <SetPiece id={ch.id} />
      </div>
      <div className="rl-vignette" />

      {!shotB ? (
        <div className="rl-shot rl-shot-a" style={{ transform: `scale(${1 + a * 0.04}) translateX(${lerp(8, -6, a)}px)` }}>
          <div className="rl-phone-a">
            <Phone>
              <AppFlow flow={ch.flow} t={appT} accent={ch.accent} printer={printerName} />
            </Phone>
          </div>
          <div className="rl-sub rl-sub-a" style={{ opacity: sub0, transform: `translateY(${(1 - sub0) * 8}px)` }}>
            <small>
              {ch.place} · {ch.time}
            </small>
            <p>{ch.beats[0]}</p>
          </div>
        </div>
      ) : (
        <div className="rl-shot rl-shot-b" style={{ transform: `scale(${1.06 - b * 0.05})` }}>
          <div className="rl-printer-b">
            <PrinterFeed model={ch.printer} p={paper} kind={ch.flow.doc} fill={fill} busy={t < 0.96} />
          </div>
          <div className="rl-phone-b">
            <Phone>
              <AppFlow flow={ch.flow} t={appT} accent={ch.accent} printer={printerName} />
            </Phone>
          </div>
          <div className="rl-sub rl-sub-b" style={{ opacity: sub1, transform: `translateY(${(1 - sub1) * 8}px)` }}>
            <small>Seznik {printerName} · no ink</small>
            <p>{ch.beats[1]}</p>
          </div>
        </div>
      )}

      <div className="rl-grain" />
      <div className="rl-flash" style={{ opacity: flash * 0.18 }} />

      {/* title card */}
      <div className="rl-card" style={{ opacity: title }}>
        <span className="rl-card-num" style={{ opacity: seg(t, 0.0, 0.035), letterSpacing: `${lerp(0.3, 0.12, ph(t, 0, 0.1))}em` }}>
          Chapter {ch.numeral}
        </span>
        <b style={{ opacity: seg(t, 0.015, 0.05), transform: `translateY(${(1 - ph(t, 0.015, 0.07)) * 10}px)` }}>{ch.title}</b>
        <small style={{ opacity: seg(t, 0.04, 0.07) }}>
          {ch.place} · {ch.time}
        </small>
      </div>

      {/* letterbox with HUD */}
      <div className="rl-bar top">
        <span>
          {ch.numeral} · {ch.title}
        </span>
        <span>
          {ch.time} · {ch.place}
        </span>
      </div>
      <div className="rl-bar bottom">
        <span>Seznik A4 · a short film</span>
        <span>
          Chapter {index + 1} of {CHAPTERS.length}
        </span>
      </div>
      <div className="rl-dip" style={{ opacity: dip }} />
    </div>
  );
}

/* ------------------------------------------------------------ the player */

export function StoryReel() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref, '0px');
  const narrow = useNarrow(700);
  const p = usePlayer(
    CHAPTERS.map((c) => c.dur),
    on,
  );
  const ch = CHAPTERS[p.index];

  const seekFrom = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    p.seek(clamp((e.clientX - r.left) / r.width) * p.total);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') p.seek(p.time + 2);
    if (e.key === 'ArrowLeft') p.seek(p.time - 2);
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      p.toggle();
    }
  };

  return (
    <div className="rl" ref={ref} data-player>
      <div className="rl-screen">
        <Fit w={narrow ? 400 : 960} h={narrow ? 640 : 540}>
          <Scene ch={ch} index={p.index} t={p.local} narrow={narrow} />
        </Fit>
        <button type="button" className={`rl-big ${p.playing ? 'is-playing' : ''}`} onClick={p.toggle} aria-label={p.playing ? 'Pause the film' : 'Play the film'}>
          {p.playing ? <Pause size={26} /> : <Play size={26} />}
        </button>
      </div>

      <div className="rl-controls">
        <button type="button" className="rl-play" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
          {p.playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <span className="rl-time">{fmt(p.time)}</span>
        <div
          className="rl-scrub"
          role="slider"
          tabIndex={0}
          aria-label="Film position"
          aria-valuemin={0}
          aria-valuemax={Math.round(p.total)}
          aria-valuenow={Math.round(p.time)}
          aria-valuetext={`Chapter ${ch.numeral}, ${ch.title}, ${fmt(p.time)}`}
          onKeyDown={onKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFrom(e);
          }}
          onPointerMove={(e) => {
            if (e.buttons) seekFrom(e);
          }}>
          {CHAPTERS.map((c, i) => (
            <span key={c.id} className="rl-seg" style={{ flex: c.dur }}>
              <i style={{ transform: `scaleX(${i < p.index ? 1 : i === p.index ? p.local : 0})` }} />
            </span>
          ))}
          <span className="rl-head" style={{ left: `${(p.time / p.total) * 100}%` }} />
        </div>
        <span className="rl-time is-total">{fmt(p.total)}</span>
      </div>

      <div className="rl-chapters" role="tablist" aria-label="Chapters">
        {CHAPTERS.map((c, i) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={i === p.index}
            data-chapter={i}
            className={`rl-ch ${i === p.index ? 'on' : ''}`}
            style={{ ['--acc' as string]: c.accent }}
            onClick={() => p.goto(i)}>
            <span className="rl-ch-num">{c.numeral}</span>
            <span className="rl-ch-text">
              <b>{c.title}</b>
              <small>
                {c.place} · {c.time}
              </small>
            </span>
            <span className="rl-ch-bar">
              <i style={{ transform: `scaleX(${i < p.index ? 1 : i === p.index ? p.local : 0})` }} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
