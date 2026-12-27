/**
 * Home: the stack. Your pages are real A4 sheets. Drag the top sheet left or right to browse, flick it up into the
 * printer slot to print. New pages slide in from the paper drawer (+). Pages sent from the website or your AI drop
 * in through the slot.
 */
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type PanInfo } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import type { AppPage } from '../types';
import { DeskBar, PrinterSlot, clearDrawerFlag, wantsDrawer, type SlotMode } from './chrome';
import { ARRIVAL, DRAWER, STACK, type Sheet } from './data';
import { ToolIcon } from './icons';
import { A4Page } from './pages';

const SHEET_W = 262;
const VISIBLE = 4;
const TILT = [0, -4, 3.4, -2.2];

function StackSheet({
  sheet,
  index,
  dealt,
  onThrow,
  onFlick,
  onOpen,
  onLift,
}: {
  sheet: Sheet;
  index: number;
  dealt: boolean;
  onThrow: () => void;
  onFlick: () => void;
  onOpen: () => void;
  onLift: (v: number) => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-16, 16]);
  const rotateX = useTransform(y, [-260, 0], [18, 0]);
  const top = index === 0;
  // A drag must never count as a tap: the pointer stays on the sheet while it moves, so motion would fire onTap too.
  const moved = useRef(false);

  const end = (_: unknown, info: PanInfo) => {
    onLift(0);
    const { offset, velocity } = info;
    if (offset.y < -110 || velocity.y < -700) {
      void animate(y, -620, { duration: 0.42, ease: [0.4, 0, 0.9, 0.6] });
      void animate(x, 0, { duration: 0.3 });
      window.setTimeout(onFlick, 380);
      return;
    }
    if (Math.abs(offset.x) > 90 || Math.abs(velocity.x) > 650) {
      const dir = offset.x < 0 ? -1 : 1;
      void animate(x, dir * 480, { duration: 0.32, ease: 'easeIn' }).then(onThrow);
      return;
    }
    void animate(x, 0, { type: 'spring', stiffness: 420, damping: 30 });
    void animate(y, 0, { type: 'spring', stiffness: 420, damping: 30 });
  };

  const initial = sheet.from ? { y: -560, rotate: -6, opacity: 1, scale: 0.9 } : !dealt || sheet.isNew ? { y: 560, rotate: 9, opacity: 1, scale: 1 } : { y: -index * 17, opacity: 0, scale: 0.85 };

  return (
    <motion.div
      className="a3-sheet-slot"
      style={{ zIndex: 10 - index }}
      initial={initial}
      animate={{ y: -index * 17, scale: 1 - index * 0.05, rotate: TILT[index] ?? 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26, delay: !dealt ? 0.08 * (VISIBLE - index) : 0 }}
    >
      <motion.div
        className={`a3-sheet${top ? ' top' : ''}`}
        style={top ? { x, y, rotate, rotateX } : undefined}
        drag={top}
        dragElastic={0.7}
        dragMomentum={false}
        onPointerDown={() => {
          moved.current = false;
        }}
        onDragStart={() => {
          moved.current = true;
        }}
        onDrag={(_, info) => top && onLift(Math.max(0, -info.offset.y) / 160)}
        onDragEnd={top ? end : undefined}
        onTap={
          top
            ? () => {
                if (!moved.current) onOpen();
              }
            : undefined
        }
        whileTap={top ? { scale: 1.02, cursor: 'grabbing' } : undefined}
      >
        <A4Page kind={sheet.kind} width={SHEET_W} />
        {sheet.isNew && !sheet.from && <span className="a3-ribbon">New · tap to fill</span>}
        {sheet.from && (
          <span className="a3-clip">
            <svg width="16" height="28" viewBox="0 0 16 28" aria-hidden>
              <path d="M5 8v12a3 3 0 0 0 6 0V5a4.5 4.5 0 0 0-9 0v15a6 6 0 0 0 12 0V8" fill="none" stroke="#6d675c" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            From {sheet.from}
          </span>
        )}
      </motion.div>
    </motion.div>
  );
}

export function Home({ nav }: { nav: (p: AppPage) => void }) {
  const [order, setOrder] = useState<Sheet[]>(STACK);
  const [seen, setSeen] = useState(1);
  const [dealt, setDealt] = useState(false);
  const [drawer, setDrawer] = useState(() => wantsDrawer());
  const [slot, setSlot] = useState<SlotMode>({ mode: 'ready' });
  const [pct, setPct] = useState(0);
  const [lift, setLift] = useState(0);
  const [arrived, setArrived] = useState(false);

  useEffect(() => {
    clearDrawerFlag();
    const a = window.setTimeout(() => setDealt(true), 1100);
    const b = window.setTimeout(() => {
      setArrived(true);
      setOrder((o) => [{ ...ARRIVAL, isNew: true }, ...o]);
      setSlot((cur) => (cur.mode === 'ready' ? { mode: 'arrived', title: `${ARRIVAL.title}, 3 pages`, from: ARRIVAL.from ?? 'Claude' } : cur));
    }, 3200);
    return () => [a, b].forEach((t) => window.clearTimeout(t));
  }, []);

  // Print progress while a flicked page goes through the slot.
  useEffect(() => {
    if (slot.mode !== 'printing') return;
    let p = 0;
    const t = window.setInterval(() => {
      p = Math.min(100, p + 3.4);
      setPct(p);
      if (p >= 100) {
        window.clearInterval(t);
        setSlot((s) => (s.mode === 'printing' ? { mode: 'done', title: s.title } : s));
      }
    }, 110);
    return () => window.clearInterval(t);
  }, [slot.mode]);

  // "Printed" and "new page arrived" messages settle back to ready.
  useEffect(() => {
    if (slot.mode !== 'done' && slot.mode !== 'arrived') return;
    const t = window.setTimeout(() => setSlot({ mode: 'ready' }), slot.mode === 'done' ? 2600 : 3400);
    return () => window.clearTimeout(t);
  }, [slot.mode]);

  const top = order[0];
  const toBack = (printed?: boolean) =>
    setOrder((o) => {
      const [first, ...rest] = o;
      const moved: Sheet = printed ? { ...first, isNew: false, from: undefined, meta: 'Printed on A4 HD · 10:43' } : { ...first, isNew: false };
      return [...rest, moved];
    });

  const flick = () => {
    setPct(0);
    setSlot({ mode: 'printing', title: top.title });
    toBack(true);
    setSeen((n) => (n % order.length) + 1);
  };

  const addFromDrawer = (d: (typeof DRAWER)[number]) => {
    setDrawer(false);
    window.setTimeout(() => {
      setOrder((o) => [{ id: `n${o.length}${d.kind}`, kind: d.kind, title: `New ${d.title.toLowerCase()}`, meta: 'Just now · tap to fill', isNew: true }, ...o]);
      setSeen(1);
    }, 260);
  };

  return (
    <div className="a3-screen">
      <PrinterSlot slot={slot} pct={pct} glow={lift} onOpen={() => nav('print')} />

      <div className="a3-home-head">
        <div>
          <small>Good morning, Ramesh</small>
          <h1>Your stack</h1>
        </div>
        <motion.span className="a3-count" key={order.length} initial={{ scale: 1.3 }} animate={{ scale: 1 }}>
          {seen} <i>of</i> {order.length}
        </motion.span>
      </div>

      <div className="a3-stack-area">
        <div className="a3-stack">
          {order.slice(0, VISIBLE).map((s, i) => (
            <StackSheet
              key={s.id}
              sheet={s}
              index={i}
              dealt={dealt}
              onLift={setLift}
              onThrow={() => {
                toBack();
                setSeen((n) => (n % order.length) + 1);
              }}
              onFlick={flick}
              onOpen={() => nav('tool')}
            />
          ))}
        </div>
      </div>

      <div className="a3-caption">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={top.id} className="a3-caption-t" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <strong>{top.title}</strong>
            <span>{top.meta}</span>
          </motion.div>
        </AnimatePresence>
        <div className="a3-hints" aria-hidden>
          <span>
            <motion.i animate={{ x: [-3, 3, -3] }} transition={{ duration: 1.6, repeat: Infinity }}>
              ⟷
            </motion.i>
            Swipe to browse
          </span>
          <span>
            <motion.i animate={{ y: [2, -4, 2] }} transition={{ duration: 1.2, repeat: Infinity }}>
              ↑
            </motion.i>
            Flick up to print
          </span>
          <span>Tap to edit</span>
        </div>
        {arrived && order[0]?.from && <span className="a3-sr">New page from {order[0].from}</span>}
      </div>

      <DeskBar page="home" nav={nav} onPlus={() => setDrawer((d) => !d)} plusOpen={drawer} />

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="a3-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.div
              className="a3-drawer"
              role="dialog"
              aria-label="Paper drawer"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => info.offset.y > 90 && setDrawer(false)}
            >
              <div className="a3-drawer-pull">
                <i />
              </div>
              <div className="a3-drawer-head">
                <h2>Paper drawer</h2>
                <button className="a3-link" onClick={() => nav('create')}>
                  All 196 papers →
                </button>
              </div>
              <div className="a3-drawer-grid">
                {DRAWER.map((d, i) => (
                  <motion.button
                    key={d.kind}
                    className="a3-pile"
                    style={{ ['--tint' as string]: d.tint }}
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.05 * i + 0.1, type: 'spring', stiffness: 300, damping: 24 }}
                    whileTap={{ y: -10, scale: 0.97 }}
                    onClick={() => addFromDrawer(d)}
                  >
                    <span className="a3-pile-paper">
                      <span className="a3-pile-under" />
                      <span className="a3-pile-under b" />
                      <A4Page kind={d.kind} width={58} />
                    </span>
                    <span className="a3-pile-t">
                      <span className="a3-pile-ic">
                        <ToolIcon k={d.icon} size={26} active={i === 0} />
                      </span>
                      <b>{d.title}</b>
                      <small>{d.hint}</small>
                    </span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
