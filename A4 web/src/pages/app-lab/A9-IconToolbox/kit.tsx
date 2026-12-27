import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

import { catOf, type ToolDef } from './data';
import { LockStateIcon, ToolIcon } from './icons';

/**
 * A slow wave across the toolbox: every `ms` the next icon replays its scene, so a few are always acting
 * something out without the whole grid moving at once. Off with reduced motion.
 */
export function useSpotlight(ms = 600) {
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setTick((t) => t + 1), ms);
    return () => window.clearInterval(id);
  }, [ms, reduce]);
  /** Replay key for the i-th icon: changes once every `period` ticks, so icons i, i + period, ... act together. */
  return (i: number, period: number) => Math.floor((tick - i + period * 100000) / Math.max(1, period));
}

export function Tile({ tool, run, onOpen, small = false, i = 0 }: { tool: ToolDef; run: number; onOpen: () => void; small?: boolean; i?: number }) {
  const [press, setPress] = useState(0);
  const cat = catOf(tool.cat);
  return (
    <motion.button
      type="button"
      className={`a9-tile${small ? ' is-small' : ''}`}
      style={{ ['--soft' as string]: cat.soft, ['--c' as string]: cat.c }}
      initial={{ opacity: 0, y: 16, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 22, delay: Math.min(i, 14) * 0.03 }}
      whileTap={{ scale: 0.93 }}
      onPointerDown={() => setPress((p) => p + 1)}
      onClick={onOpen}
      aria-label={`${tool.name}. ${tool.says}${tool.plus ? '. Plus' : ''}`}>
      <span className="a9-tile-ic">
        <ToolIcon name={tool.icon} run={`${run}-${press}`} size={small ? 46 : 62} c={cat.c} soft={cat.soft} />
      </span>
      <span className="a9-tile-name">{tool.name}</span>
      {tool.plus ? (
        <span className="a9-tile-plus" title="Plus">
          <LockStateIcon locked size={small ? 16 : 20} delay={0.5 + i * 0.03} />
        </span>
      ) : null}
      {tool.isNew ? <em className="a9-tile-new">New</em> : null}
    </motion.button>
  );
}

export function BackButton({ onClick, label = 'Back' }: { onClick: () => void; label?: string }) {
  return (
    <motion.button type="button" className="a9-back" onClick={onClick} whileTap={{ scale: 0.9, x: -3 }} aria-label={label}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M15 5l-7 7 7 7" />
      </svg>
    </motion.button>
  );
}
