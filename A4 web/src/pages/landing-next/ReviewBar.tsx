/** Lab only: mark each section Keep, Change or Drop while looking at it. Choices stay in this browser. */
import { useEffect, useState } from 'react';

import { goTo } from './motion';

const PARTS = [
  ['hero', 'Hero'],
  ['heat', 'No ink'],
  ['steps', 'Three steps'],
  ['desks', 'Sideways pages'],
  ['studio', 'Real devices'],
  ['convert', 'Convert files'],
  ['read', 'Read a photo'],
  ['templates', 'Templates'],
  ['work', 'Kinds of work'],
  ['anywhere', 'Print from anywhere'],
  ['safe', 'Safety'],
  ['india', 'Made in India'],
  ['printers', 'Printers'],
  ['plans', 'Plans and questions'],
  ['start', 'Green finale'],
] as const;
export const HERO_NAMES = ['3D page', 'Laptop opens', 'Phone in the middle', 'Printed headline', 'Heat dots', 'Phone sends', 'Both printers', 'Never stops'];
const CHOICES = ['Keep', 'Change', 'Drop'] as const;
type Choice = (typeof CHOICES)[number];
const KEY = 'seznik.landingNext.choices';

export function ReviewBar({ hero, onHero }: { hero: number; onHero: (i: number) => void }) {
  const [at, setAt] = useState(0);
  const [copied, setCopied] = useState(false);
  const [picks, setPicks] = useState<Record<string, Choice>>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) ?? '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const eye = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setAt(Math.max(0, PARTS.findIndex(([id]) => id === e.target.id)))), { rootMargin: '-50% 0px -49% 0px' });
    document.querySelectorAll('[data-section]').forEach((el) => eye.observe(el));
    return () => eye.disconnect();
  }, []);

  const [id, name] = PARTS[at];
  const pick = (choice: Choice) => {
    const next = { ...picks, [id]: choice };
    setPicks(next);
    setCopied(false);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const copy = async () => {
    await navigator.clipboard.writeText(PARTS.map(([key, label], i) => `${i + 1}. ${label}: ${key === 'hero' ? `${hero + 1}, ${HERO_NAMES[hero]}` : (picks[key] ?? 'not decided')}`).join('\n'));
    setCopied(true);
  };

  return (
    <aside className="ln-review" aria-label="Review this design">
      <button type="button" className="ln-step" onClick={() => goTo(PARTS[Math.max(0, at - 1)][0])} disabled={at === 0} aria-label="Previous section">
        ‹
      </button>
      <span className="ln-review-name">
        <b>
          {at + 1}/{PARTS.length}
        </b>{' '}
        {id === 'hero' ? `Hero: ${HERO_NAMES[hero]}` : name}
      </span>
      <button type="button" className="ln-step" onClick={() => goTo(PARTS[Math.min(PARTS.length - 1, at + 1)][0])} disabled={at === PARTS.length - 1} aria-label="Next section">
        ›
      </button>
      {id === 'hero' ? (
        <span className="ln-review-picks ln-review-heroes" role="group" aria-label="Choose a hero">
          {HERO_NAMES.map((n, i) => (
            <button key={n} type="button" aria-pressed={i === hero} aria-label={`Hero ${i + 1}: ${n}`} title={n} onClick={() => onHero(i)}>
              {i + 1}
            </button>
          ))}
        </span>
      ) : (
      <span className="ln-review-picks">
        {CHOICES.map((c) => (
          <button key={c} type="button" aria-pressed={picks[id] === c} onClick={() => pick(c)}>
            {c}
          </button>
        ))}
      </span>
      )}
      <button type="button" className="ln-copy" onClick={() => void copy()}>
        {copied ? 'Copied' : 'Copy choices'}
      </button>
    </aside>
  );
}
