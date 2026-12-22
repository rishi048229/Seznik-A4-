import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export const EASE = [0.22, 1, 0.36, 1] as const;

export const listIn = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.05 } },
};
export const itemIn = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
};

export function Num({ value, format }: { value: number; format: (n: number) => string }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      from.current = value;
      return;
    }
    const c = animate(from.current, value, {
      duration: 0.6,
      ease: EASE,
      onUpdate: (v) => {
        from.current = v;
        setShown(v);
      },
    });
    return () => c.stop();
  }, [value, reduce]);
  return <span className="s10-num">{format(shown)}</span>;
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`s10-switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
      <motion.span layout transition={{ type: 'spring', stiffness: 600, damping: 36 }} />
    </button>
  );
}

/** Numbered editorial section heading. */
export function Sec({ n, title, aside, children, id }: { n?: string; title: string; aside?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <motion.section className="s10-sec" variants={itemIn} id={id}>
      <header className="s10-sec-head">
        {n ? <span className="s10-sec-n">{n}</span> : null}
        <h2>{title}</h2>
        {aside ? <span className="s10-sec-aside">{aside}</span> : null}
      </header>
      {children}
    </motion.section>
  );
}

/** The preview column: a desk with the page on it and a caption strip. */
export function Desk({ label, meta, right, children }: { label: ReactNode; meta?: ReactNode; right?: ReactNode; children: ReactNode }) {
  return (
    <aside className="s10-desk" aria-label="Live preview">
      <div className="s10-desk-cap">
        <span className="s10-live">
          <i /> Live preview
        </span>
        <b>{label}</b>
        {meta ? <small>{meta}</small> : null}
        {right ? <span className="s10-desk-right">{right}</span> : null}
      </div>
      <div className="s10-desk-stage">{children}</div>
    </aside>
  );
}
