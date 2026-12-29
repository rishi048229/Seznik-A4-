import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import { liveIconFor } from '~/components/icons/live';
import { EASE } from '~/components/motion';
import { QUICK_ACTIONS } from '~/studio/data';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/** The + menu's tiles: everything the printer can start from, most used first (same list as the app). */
export function CreateGrid({ onPick, animate = true }: { onPick?: () => void; animate?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div className="create-grid">
      {QUICK_ACTIONS.map((action, index) => {
        const Icon = liveIconFor(action);
        return (
        <motion.div
          key={action.key}
          initial={animate && !reduce ? { opacity: 0, y: 10, scale: 0.96 } : false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.03 + index * 0.014, duration: 0.28, ease: EASE }}>
          <Link to={action.to} className="create-tile" onClick={onPick} title={action.hint}>
            <StoryBox className="create-tile-ico">
              <Icon size={24} />
            </StoryBox>
            <b>{action.label}</b>
            <small>{action.hint}</small>
          </Link>
        </motion.div>
        );
      })}
    </div>
  );
}

/** The glass panel that opens from the + button, over a soft scrim. Esc or a click outside closes it. */
export function CreateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    panel.current?.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.button
            key="scrim"
            type="button"
            className="create-scrim"
            aria-label="Close the create menu"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          />
          <motion.div
            key="panel"
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="What are we printing?"
            className="create-panel"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.26, ease: EASE }}>
            <h2 className="create-heading">What are we printing?</h2>
            <CreateGrid onPick={onClose} />
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
