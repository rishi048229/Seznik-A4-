import { animate, motion, useReducedMotion, type Variants } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export const EASE = [0.22, 1, 0.36, 1] as const;

export const grid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045, delayChildren: 0.04 } },
};

export const tileIn: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE } },
};

export type Tone = 'white' | 'mint' | 'peach' | 'lilac' | 'sky' | 'sun' | 'ink' | 'green';

/** One bento tile. `area` places it in the page grid. */
export function Tile({ area, tone = 'white', className = '', children, as = 'section', label }: { area?: string; tone?: Tone; className?: string; children: ReactNode; as?: 'section' | 'div'; label?: string }) {
  const Comp = as === 'div' ? motion.div : motion.section;
  return (
    <Comp variants={tileIn} className={`s9-tile s9-t-${tone} ${className}`} style={area ? { gridArea: area } : undefined} aria-label={label}>
      {children}
    </Comp>
  );
}

export function TileHead({ icon, title, sub, right }: { icon?: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="s9-th">
      {icon ? <span className="s9-th-icon">{icon}</span> : null}
      <span className="s9-th-text">
        <b>{title}</b>
        {sub ? <small>{sub}</small> : null}
      </span>
      {right ? <span className="s9-th-right">{right}</span> : null}
    </header>
  );
}

/** A number that rolls to its new value. */
export function Num({ value, format }: { value: number; format: (n: number) => string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.7,
      ease: EASE,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value, reduce]);
  return <span className="s9-num">{format(shown)}</span>;
}

/** Storage ring: one arc on a quiet track. */
export function Ring({ value, size = 112, stroke = 11, children }: { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="s9-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--s9-track)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--s9-green)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - value) }}
          transition={{ duration: 1.1, ease: EASE, delay: 0.25 }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="s9-ring-center">{children}</div>
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`s9-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 36 }} />
    </button>
  );
}

/** Small A4 thumbnail drawn in CSS, by kind of document. */
export function Thumb({ kind }: { kind: string }) {
  return (
    <span className={`s9-thumb s9-thumb-${kind}`} aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
