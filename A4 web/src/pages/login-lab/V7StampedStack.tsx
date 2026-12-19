/**
 * Login variant V7: STAMPED STACK (a hybrid of V2 Paper Stack and V5 Stamp & Fold).
 *
 * V2's depth scene is the stage: nine A4 documents floating in layers with pointer parallax, the front
 * sheet is the form. V5's personality is the interaction language on that sheet:
 *   - a rubber-stamped SEZNIK seal thumps onto the sheet corner on load and on every screen change,
 *   - focus draws a pen underline (CSS, see v7.css),
 *   - loading signs a signature across the button,
 *   - a rejected submit thumps a red REJECTED stamp (the stack shudders too, that is V2's),
 *   - success lands the big green SIGNED IN stamp, then the sheet folds away into a paper plane that
 *     glides out while V2's documents fan into an arc and settle.
 *
 * It reuses V2PaperStack unchanged (form, state machine, scene) and V5's Stamp and PlaneIcon. The overlay
 * listens to what V2 renders (button loading flag, success panel, error lines, the shake) instead of
 * reaching into its state, so V2 stays untouched. The overlay is portalled INTO the sheet's wrapper, so it
 * tilts with the sheet.
 *
 * Phone port notes: the seal, stamps, plane and signature are SVG + transforms + opacity (Reanimated and
 * react-native-svg). The sheet fold is a scale/rotate/opacity keyframe on the paper view. The speckled
 * ink is an SVG turbulence filter on web; on the phone use a Skia noise shader or a PNG mask.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';

import V2PaperStack from './V2PaperStack';
import './v5.css';
import './v7.css';
import { PlaneIcon, Stamp, type StampKind } from './v5-parts';
import { SeznikMark } from './v23-kit';
import type { LoginVariantProps } from './shared';

/* ------------------------------------------------------------------ the seal */

function Seal({ reduced, delay }: { reduced: boolean; delay: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <div className="v7-seal-slot" aria-hidden="true">
      <motion.div
        className="v7-seal"
        initial={reduced ? false : { scale: 2.5, y: -46, opacity: 0, rotate: -34 }}
        animate={reduced ? { opacity: 1 } : { scale: [2.5, 0.88, 1.06, 1], y: [-46, 5, -2, 0], opacity: [0, 1, 1, 1], rotate: [-34, -15, -13, -14] }}
        transition={{ duration: 0.6, delay, times: [0, 0.55, 0.8, 1], ease: 'easeOut' }}
      >
        <svg viewBox="0 0 96 96" width="100%" height="100%" fill="none">
          <defs>
            <path id={`${id}-arc`} d="M48 48 m-32 0 a32 32 0 1 1 64 0 a32 32 0 1 1 -64 0" />
            <filter id={`${id}-wear`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n" />
              <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.4" result="a" />
              <feComposite in="SourceGraphic" in2="a" operator="in" />
            </filter>
          </defs>
          <g filter={`url(#${id}-wear)`} stroke="currentColor" fill="currentColor">
            <circle cx="48" cy="48" r="45" strokeWidth="3.4" fill="none" />
            <circle cx="48" cy="48" r="38.5" strokeWidth="1.2" fill="none" />
            <circle cx="48" cy="48" r="23" strokeWidth="1.2" fill="none" />
            <text fontSize="9.6" fontWeight="800" letterSpacing="1.9" stroke="none" fontFamily="system-ui, sans-serif">
              <textPath href={`#${id}-arc`} startOffset="0">
                SEZNIK A4 · VERIFIED ·
              </textPath>
            </text>
          </g>
        </svg>
        <span className="v7-seal-mark">
          <SeznikMark size={26} />
        </span>
      </motion.div>
      {!reduced && (
        <motion.span
          className="v7-seal-ring"
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: [0.7, 1.7], opacity: [0.5, 0] }}
          transition={{ duration: 0.8, delay: delay + 0.3, ease: 'easeOut' }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ the paper plane */

function Plane() {
  return (
    <div className="v7-plane-slot" aria-hidden="true">
      <svg className="v7-trail" viewBox="0 0 600 420" fill="none">
        <motion.path
          d="M0 400 C 120 360 260 300 340 210 S 520 40 600 0"
          stroke="var(--v7-trail)"
          strokeWidth="2.4"
          strokeDasharray="2 9"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.9 }}
          animate={{ pathLength: 1, opacity: [0.9, 0.9, 0] }}
          transition={{ duration: 1.5, ease: 'easeOut', times: [0, 0.7, 1] }}
        />
      </svg>
      <motion.div
        className="v7-plane"
        initial={{ x: -10, y: 8, rotate: 6, scale: 0.35, opacity: 0 }}
        animate={{
          x: [-10, 90, 240, 420, 640],
          y: [8, -40, -140, -270, -440],
          rotate: [6, -10, -24, -30, -34],
          scale: [0.35, 0.95, 1.08, 0.95, 0.6],
          opacity: [0, 1, 1, 1, 0],
        }}
        transition={{ duration: 1.5, ease: 'easeInOut', times: [0, 0.18, 0.45, 0.75, 1] }}
      >
        <PlaneIcon size={118} />
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ overlay logic */

type Success = { kind: StampKind; key: number };

export default function V7StampedStack(props: LoginVariantProps) {
  const { dark, reducedMotion: reduced, screen } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const [wrap, setWrap] = useState<HTMLElement | null>(null);
  const [rejectKey, setRejectKey] = useState(0);
  const [success, setSuccess] = useState<Success | null>(null);
  const [fly, setFly] = useState(false);
  const [showPlane, setShowPlane] = useState(0);

  // Find the sheet wrapper V2 renders, so the overlay can live inside it (and tilt with it).
  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWrap(rootRef.current?.querySelector<HTMLElement>('.v2-wrap') ?? null);
  }, []);

  // Watch what V2 renders to know when to stamp.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let prevErrs = 0;
    let prevDone = false;
    let lastReject = 0;
    let seq = 0;
    let raf = 0;
    const reject = () => {
      const t = Date.now();
      if (t - lastReject < 900) return;
      lastReject = t;
      setRejectKey((k) => k + 1);
    };
    const scan = () => {
      const errs = root.querySelectorAll('.v2-err').length;
      if (errs > 0 && prevErrs === 0) reject();
      prevErrs = errs;
      const done = !!root.querySelector('.v2-done');
      if (done && !prevDone) {
        // A sign-in / verified code celebrates (stamp + paper plane); "account created" / "code sent" just
        // get a small SENT stamp. The success panel's title tells them apart.
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const celebrate = /signed in|verified/i.test(root.querySelector('.v2-done h2')?.textContent ?? '');
          seq += 1;
          setSuccess({ kind: celebrate ? 'signed' : 'sent', key: seq });
          if (celebrate) setFly(true);
        });
      } else if (!done && prevDone) {
        cancelAnimationFrame(raf);
        setSuccess(null);
        setFly(false);
      }
      prevDone = done;
    };
    const mo = new MutationObserver(scan);
    mo.observe(root, { subtree: true, childList: true });

    // V2 shudders the whole stack on every failed submit: that is the cue for the red stamp, even when
    // the same error text is already on screen.
    const shake = root.querySelector<HTMLElement>('.v2-shake');
    const so = new MutationObserver(() => {
      const tf = shake?.style.transform ?? '';
      if (tf && tf !== 'none' && !/translateX\(0px\)/.test(tf)) reject();
    });
    if (shake) so.observe(shake, { attributes: true, attributeFilter: ['style'] });
    scan();
    return () => {
      mo.disconnect();
      so.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  // The plane leaves a beat after the stamp lands, while the sheet folds (see v7.css).
  const celebrating = success?.kind === 'signed' && !reduced;
  useEffect(() => {
    if (!celebrating || !success) return;
    const t = setTimeout(() => setShowPlane(success.key), 1500);
    const off = setTimeout(() => setShowPlane(0), 3100);
    return () => {
      clearTimeout(t);
      clearTimeout(off);
    };
  }, [celebrating, success]);

  // Drop the red stamp after a moment.
  const [rejectShown, setRejectShown] = useState(0);
  useEffect(() => {
    if (rejectKey === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRejectShown(rejectKey);
    const t = setTimeout(() => setRejectShown(0), 1700);
    return () => clearTimeout(t);
  }, [rejectKey]);

  const overlay = (
    <div className="v7-overlay" aria-hidden="true">
      <Seal key={screen} reduced={reduced} delay={0.55} />
      <AnimatePresence>
        {rejectShown > 0 && !success ? (
          <motion.div key={`rej-${rejectShown}`} className="v7-stamp-layer v7-reject" exit={{ opacity: 0, transition: { duration: 0.35 } }}>
            <Stamp kind="rejected" reduced={reduced} />
          </motion.div>
        ) : null}
      </AnimatePresence>
      {success ? (
        <div key={`ok-${success.key}`} className={`v7-stamp-layer v7-ok v7-ok-${success.kind}`}>
          <Stamp kind={success.kind} reduced={reduced} />
        </div>
      ) : null}
      {showPlane > 0 ? <Plane key={showPlane} /> : null}
    </div>
  );

  return (
    <div ref={rootRef} className="v7-root" data-dark={dark ? 'true' : 'false'} data-fly={fly && !reduced ? 'true' : undefined}>
      <V2PaperStack {...props} />
      {wrap ? createPortal(overlay, wrap) : null}
    </div>
  );
}
