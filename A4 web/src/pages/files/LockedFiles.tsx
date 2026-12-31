import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';

import type { FileKind } from '@/lib/cloud-files';
import { foldersOf } from '@/lib/cloud-folders';
import { EXAMPLE_FILES, PADLOCK, PEEK_MS } from '@/lib/cloud-intro';
import { PLUS_SCENES } from '@/lib/plus-scenes';
import { PlusScene } from '~/components/PlusScene';
import { CloudFolder } from './CloudFolder';
import './locked-files.css';

const FOLDERS = foldersOf([]);

/** Cloud files on the Free plan: the real folders behind padlocks, and a short scene of what they do. */
export function LockedFiles({ signedIn }: { signedIn: boolean }) {
  /** The folder just clicked shows its papers and shakes its lock; `n` starts the shake again. */
  const [peek, setPeek] = useState<{ id: string; n: number } | null>(null);
  useEffect(() => {
    if (!peek) return;
    const timer = setTimeout(() => setPeek(null), PEEK_MS);
    return () => clearTimeout(timer);
  }, [peek]);
  return (
    <div className="lk">
      <section className="lk-files" aria-label="Your folders, locked">
        <header>
          <span className="lk-big">
            <Padlock key={peek?.n ?? 0} size={34} />
          </span>
          <div>
            <h2>Your folders are ready</h2>
            <p>{signedIn ? 'Professional unlocks them.' : 'Sign in, then Professional unlocks them.'} Click one to look inside. The files are examples.</p>
          </div>
        </header>
        <ul>
          {FOLDERS.map((f, i) => (
            <li key={f.id}>
              <button type="button" className="fl-folder" aria-label={`${f.label} folder, locked`} onClick={() => setPeek((p) => ({ id: f.id, n: (p?.n ?? 0) + 1 }))}>
                <CloudFolder folder={f} files={EXAMPLE_FILES[f.id as FileKind]} open={peek?.id === f.id} />
                <span className={`lk-lock${peek?.id === f.id ? ' is-shaking' : ''}`} style={{ '--wait': `${250 + i * 110}ms` } as CSSProperties}>
                  <Padlock size={18} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <Explainer signedIn={signedIn} />
    </div>
  );
}

const Padlock = ({ size }: { size: number }) => (
  <svg className="lk-pad" width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
    <path className="lk-shackle" d={PADLOCK.shackle} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="4.5" y="10.5" width="15" height="10.5" rx="3" fill="currentColor" />
    <path d="M12 14.4v2.6" stroke="var(--lk-hole)" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

function Explainer({ signedIn }: { signedIn: boolean }) {
  const [step, setStep] = useState(0);
  /** A clicked step plays from its own second. */
  const [from, setFrom] = useState({ at: 0, run: 0 });
  return (
    <section className="lk-why" aria-label="What Cloud files do">
      <PlusScene key={from.run} id="cloud_sync" from={from.at} onStep={setStep} />
      <ol>
        {PLUS_SCENES.cloud_sync.steps.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              className={i === step ? 'on' : ''}
              aria-current={i === step ? 'step' : undefined}
              onClick={() => {
                setStep(i);
                setFrom((f) => ({ at: s.at, run: f.run + 1 }));
              }}>
              <b>{i + 1}</b>
              <span>
                <strong>{s.title}</strong>
                <small>{s.text}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <Link to={signedIn ? '/account/plus' : '/auth'} className="btn btn-primary">
        {signedIn ? 'See Professional' : 'Sign in'}
      </Link>
      <p>{signedIn ? 'On Starter your work stays on this device.' : 'Cloud files come with Professional.'}</p>
    </section>
  );
}
