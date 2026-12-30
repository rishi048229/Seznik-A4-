import { useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

import { useOnScreen } from './engine';

/**
 * A section that plays by itself: step 1, 2, 3… while it is on screen, no scrolling needed. React draws once per step;
 * everything in between is a CSS transition, so it stays smooth on a small laptop. A click picks a step and stops the
 * tour. With reduced motion it waits for clicks.
 */
export function useAutoSteps(count: number, seconds: number) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(ref, '0px');
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(false);
  const playing = seen && !picked && !reduce;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setStep((s) => (s + 1) % count), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, step, count, seconds]);
  const pick = (next: number) => {
    setPicked(true);
    setStep(next);
  };
  return { ref, step, pick, playing };
}
