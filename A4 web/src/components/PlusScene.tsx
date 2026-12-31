import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import type { PlanFeature } from '@/lib/plan';
import { FILE_COLORS, PLUS_SCENES, poseAt, printedAt, RATIO, STAGE, stepAt, type Actor, type PlusPicture } from '@/lib/plus-scenes';
import { RefreshCw } from '~/components/icons/glyph';
import { CloudFolder } from '~/pages/files/CloudFolder';
import './plus-scene.css';

const cq = (n: number) => `${(n / STAGE.width) * 100}cqw`;
const pic = (name: PlusPicture) => `/plus/${name}.webp`;

/**
 * One Plus feature, shown as a short moving scene (the scenes are in src/lib/plus-scenes.ts, shared with the app).
 * `from` is the second it starts at; a new `run` plays it again. `onStep` tells which step is on, `onEnd` that it is over.
 */
export function PlusScene({ id, from = 0, run = 0, onStep, onEnd }: { id: PlanFeature; from?: number; run?: number; onStep?: (step: number) => void; onEnd?: () => void }) {
  const scene = PLUS_SCENES[id];
  const still = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const seen = useInView(box, { amount: 0.4 });
  const t = useMotionValue(from);
  const [over, setOver] = useState(false);
  const [again, setAgain] = useState(0);
  const say = useRef({ onStep, onEnd });
  useEffect(() => {
    say.current = { onStep, onEnd };
  });
  useEffect(() => {
    if (still) {
      t.set(from ? Math.min(scene.seconds, from + 2) : scene.still);
      return;
    }
    if (!seen) return;
    // It waits for the reader when the stage is off the screen, and goes on from the same second.
    const start = again || t.get() >= scene.seconds ? 0 : Math.max(from, t.get());
    let step = -1;
    const play = animate(t, [start, scene.seconds], {
      duration: scene.seconds - start,
      ease: 'linear',
      onUpdate: (now) => {
        const next = stepAt(scene, now);
        if (next !== step) say.current.onStep?.((step = next));
      },
      onComplete: () => {
        setOver(true);
        say.current.onEnd?.();
      },
    });
    return () => play.stop();
  }, [again, from, run, scene, seen, still, t]);
  return (
    <div ref={box} className="ps">
      <div className="ps-stage" aria-hidden>
        {scene.actors.map((actor, i) => (
          <Thing key={i} actor={actor} t={t} />
        ))}
      </div>
      {over && !still ? (
        <button
          type="button"
          className="ps-again"
          onClick={() => {
            setOver(false);
            t.set(0);
            setAgain((n) => n + 1);
          }}>
          <RefreshCw size={15} /> Play again
        </button>
      ) : null}
    </div>
  );
}

function Thing({ actor, t }: { actor: Actor; t: MotionValue<number> }) {
  const ratio = actor.kind in RATIO ? RATIO[actor.kind as keyof typeof RATIO] : 0;
  const h = ratio ? actor.w / ratio : 0;
  const transform = useTransform(t, (now) => {
    const [x, y, scale, turn] = poseAt(actor.frames, now);
    return `translate(${cq(x)}, ${cq(y)}) translate(-50%, -50%) rotate(${turn}deg) scale(${scale})`;
  });
  const opacity = useTransform(t, (now) => poseAt(actor.frames, now)[4]);
  return (
    <motion.span className={`ps-thing ps-${actor.kind}`} style={{ width: cq(actor.w), height: h ? cq(h) : undefined, transform, opacity }}>
      <Look actor={actor} t={t} />
    </motion.span>
  );
}

function Look({ actor, t }: { actor: Actor; t: MotionValue<number> }): ReactNode {
  switch (actor.kind) {
    case 'phone':
    case 'laptop':
    case 'page':
      return <img src={pic(actor.picture)} alt="" />;
    case 'print':
      return <Print actor={actor} t={t} />;
    case 'printer':
      return <img src="/printers/a4-lite.webp" alt="" />;
    case 'folder':
      return <SceneFolder actor={actor} t={t} />;
    case 'file':
      return (
        <>
          <em style={{ background: FILE_COLORS[actor.mark] }}>{actor.mark}</em>
          <i />
          <i />
          <i />
        </>
      );
    case 'swap':
      return <RefreshCw />;
    case 'bubble':
      return <span className={actor.mine ? 'is-mine' : ''}>{actor.text}</span>;
    case 'tag':
      return <span className={actor.strong ? 'is-strong' : ''}>{actor.text}</span>;
    default:
      return null;
  }
}

function Print({ actor, t }: { actor: Extract<Actor, { kind: 'print' }>; t: MotionValue<number> }) {
  const y = useTransform(t, (now) => `${(1 - printedAt(actor.out, now)) * 100}%`);
  return <motion.img src={pic(actor.picture)} alt="" style={{ y }} />;
}

function SceneFolder({ actor, t }: { actor: Extract<Actor, { kind: 'folder' }>; t: MotionValue<number> }) {
  const isOpen = (now: number) => actor.open.some(([a, b]) => now >= a && now < b);
  const [open, setOpen] = useState(isOpen(t.get()));
  useEffect(() => t.on('change', (now) => setOpen(isOpen(now))));
  return <CloudFolder folder={actor} files={[]} open={open} />;
}
