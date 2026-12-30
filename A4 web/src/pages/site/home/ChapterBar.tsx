/** A small menu that stays on screen and shows which part of the page you are in. */
import { useEffect, useRef, useState } from 'react';

import './chapters.css';

const CHAPTERS = [
  { id: 'the-app', label: 'The app' },
  { id: 'tools', label: 'Tools' },
  { id: 'convert', label: 'Convert' },
  { id: 'papers', label: 'Your work' },
  { id: 'templates', label: 'Templates' },
  { id: 'print-anywhere', label: 'Anywhere' },
  { id: 'safe', label: 'Safety' },
  { id: 'no-ink', label: 'Printers' },
  { id: 'plans', label: 'Plans' },
  { id: 'start', label: '' },
];

export function ChapterBar() {
  const [now, setNow] = useState('');
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let last = 0;
    const read = () => {
      last = 0;
      let found = '';
      for (const c of CHAPTERS) {
        const top = document.getElementById(c.id)?.getBoundingClientRect().top;
        if (top !== undefined && top < window.innerHeight * 0.45) found = c.id;
      }
      setNow(found);
    };
    const onScroll = () => {
      if (!last) last = window.setTimeout(read, 90);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(last);
    };
  }, []);
  // On a phone the row is wider than the screen: keep the current part in view.
  useEffect(() => {
    const box = row.current;
    const on = box?.querySelector<HTMLElement>('.on');
    if (box && on) box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  }, [now]);
  return (
    <nav className={`chap ${now && now !== 'start' ? 'is-in' : ''}`} aria-label="On this page">
      <div ref={row} className="chap-row">
        {CHAPTERS.filter((c) => c.label).map((c) => (
          <a
            key={c.id}
            href={`#${c.id}`}
            className={now === c.id ? 'on' : ''}
            aria-current={now === c.id ? 'location' : undefined}
            onClick={(event) => {
              const target = document.getElementById(c.id);
              if (!target) return;
              event.preventDefault();
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}>
            {c.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
