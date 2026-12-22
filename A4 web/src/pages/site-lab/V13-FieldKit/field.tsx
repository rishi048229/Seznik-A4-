/**
 * The field reel: four scenes on a "field monitor". Each scene plays the phone app and the printer feeding the page,
 * with a live field log and HUD. Auto-plays on screen; play/pause, scrubber and scene buttons. Reduced motion holds a still.
 */
import { Battery, Bluetooth, Check, Pause, Play } from 'lucide-react';
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

import { SCENES, type Scene } from './content';
import { Fit } from './docs';
import { clamp, ph, seg, useOnScreen, usePlayer } from './engine';
import { useNarrow } from './kit';
import { AppFlow, fillFor, Phone, PrinterFeed } from './screens';

const ACC = '#ff7a1a';
const fmt = (s: number) => `00:${String(Math.floor(s)).padStart(2, '0')}`;

function Frame({ sc, t, narrow }: { sc: Scene; t: number; narrow: boolean }) {
  const paper = ph(t, 0.68, 0.98);
  const fill = sc.flow.mode === 'template' ? fillFor(sc.flow.doc, sc.flow.fields) : {};
  const fade = Math.max(0.15, Math.min(seg(t, 0, 0.04), 1 - seg(t, 0.97, 1)));
  const steps = [0.18, 0.48, 0.9];
  const secs = String(12 + Math.floor(t * 8)).padStart(2, '0');
  const printerName = sc.printer === 'a4-hd' ? 'A4 HD' : 'A4 Lite';
  return (
    <div className={`fm ${narrow ? 'is-narrow' : ''} fm-${sc.id}`}>
      <div className="fm-map" style={{ transform: `scale(${1.04 + t * 0.04}) translate(${-t * 10}px, ${-t * 6}px)` }} />
      <div className="fm-grid" />
      <div className="fm-cast" style={{ opacity: fade }}>
        <div className="fm-phone">
          <Phone>
            <AppFlow flow={sc.flow} t={t} accent={ACC} printer={printerName} />
          </Phone>
        </div>
        <div className="fm-printer">
          <PrinterFeed model={sc.printer} p={paper} kind={sc.flow.doc} fill={fill} busy={t > 0.66 && t < 0.98} />
        </div>
        <div className="fm-log">
          <small>Field log · {sc.code}</small>
          {sc.log.map((line, i) => {
            const on = t >= steps[i];
            return (
              <div key={line} className={`fm-log-row ${on ? 'on' : ''}`} style={{ opacity: on ? 1 : 0.28 }}>
                <span>{on ? <Check size={11} /> : null}</span>
                <b>{line}</b>
              </div>
            );
          })}
          <em className="fm-tag" style={{ opacity: seg(t, 0.7, 0.76) }}>
            {sc.tag(t)}
          </em>
        </div>
      </div>
      <div className="fm-hud top">
        <span>
          <i className="fm-rec" /> {sc.code} · {sc.place}
        </span>
        <span className="fm-clock">
          {sc.time}:{secs}
        </span>
      </div>
      <div className="fm-hud bottom">
        <span>
          <Bluetooth size={12} /> Connected · {printerName}
        </span>
        <span>
          <Battery size={13} /> On battery
        </span>
        <span className="fm-hud-hide">A4 · 216 mm · no ink</span>
      </div>
      <span className="fm-corner tl" />
      <span className="fm-corner tr" />
      <span className="fm-corner bl" />
      <span className="fm-corner br" />
    </div>
  );
}

export function FieldReel() {
  const ref = useRef<HTMLDivElement>(null);
  const on = useOnScreen(ref, '0px');
  const narrow = useNarrow(700);
  const p = usePlayer(
    SCENES.map((s) => s.dur),
    on,
  );
  const sc = SCENES[p.index];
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
    <div className="fr" ref={ref} data-player>
      <div className="fr-scenes" role="tablist" aria-label="Scenes">
        {SCENES.map((s, i) => (
          <button key={s.id} type="button" role="tab" aria-selected={i === p.index} data-chapter={i} className={`fr-scene ${i === p.index ? 'on' : ''}`} onClick={() => p.goto(i)}>
            <span className="fr-code">{s.code}</span>
            <span className="fr-text">
              <b>{s.title}</b>
              <small>
                {s.who} · {s.time}
              </small>
            </span>
            <span className="fr-bar">
              <i style={{ transform: `scaleX(${i < p.index ? 1 : i === p.index ? p.local : 0})` }} />
            </span>
          </button>
        ))}
      </div>
      <div className="fr-main">
        <div className="fr-screen">
          <Fit w={narrow ? 400 : 960} h={narrow ? 640 : 560}>
            <Frame sc={sc} t={p.local} narrow={narrow} />
          </Fit>
          <button type="button" className={`fr-big ${p.playing ? 'is-playing' : ''}`} onClick={p.toggle} aria-label={p.playing ? 'Pause the reel' : 'Play the reel'}>
            {p.playing ? <Pause size={22} /> : <Play size={22} />}
          </button>
        </div>
        <div className="fr-controls">
          <button type="button" className="fr-play" onClick={p.toggle} aria-label={p.playing ? 'Pause' : 'Play'}>
            {p.playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <div
            className="fr-scrub"
            role="slider"
            tabIndex={0}
            aria-label="Reel position"
            aria-valuemin={0}
            aria-valuemax={Math.round(p.total)}
            aria-valuenow={Math.round(p.time)}
            aria-valuetext={`${sc.code}, ${sc.title}, ${fmt(p.time)}`}
            onKeyDown={onKey}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              seekFrom(e);
            }}
            onPointerMove={(e) => {
              if (e.buttons) seekFrom(e);
            }}>
            <span className="fr-track">
              <i style={{ width: `${(p.time / p.total) * 100}%` }} />
            </span>
            {SCENES.map((s, i) => (
              <span key={s.id} className="fr-tick" style={{ left: `${(p.starts[i] / p.total) * 100}%` }} />
            ))}
          </div>
          <span className="fr-time">
            {fmt(p.time)} / {fmt(p.total)}
          </span>
        </div>
      </div>
    </div>
  );
}
