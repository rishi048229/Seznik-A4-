import { useState } from 'react';

import { AiMark } from './AiMark';
import { AiConnectStage } from './AiConnectStage';
import { AI_GUIDE_APPS, AI_PROMPTS, AI_TIPS, SEZNIK_AI_ADDRESS } from '@/lib/ai-guide';
import { Check, Copy } from '~/components/icons/glyph';
import { toast } from '~/lib/dialog';
import './ai-guide.css';

/** Copies, and says so on the button that was pressed. */
function useCopied() {
  const [done, setDone] = useState('');
  const copy = (text: string) =>
    void navigator.clipboard.writeText(text).then(
      () => {
        setDone(text);
        setTimeout(() => setDone((d) => (d === text ? '' : d)), 1800);
      },
      () => toast({ message: 'Could not copy. Select the text and copy it yourself.', tone: 'danger' }),
    );
  return { done, copy };
}

/** How to connect, for the three AI apps people ask about: the steps, and a moving picture of the one that is on. */
export function AiSteps() {
  const [id, setId] = useState(AI_GUIDE_APPS[0].id);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const { done, copy } = useCopied();
  const app = AI_GUIDE_APPS.find((a) => a.id === id) ?? AI_GUIDE_APPS[0];
  return (
    <div className="ag">
      <div className="ag-apps" role="group" aria-label="Your AI app">
        {AI_GUIDE_APPS.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={a.id === id}
            onClick={() => {
              setId(a.id);
              setStep(0);
            }}>
            <AiMark id={a.id} size={30} />
            <span>{a.name}</span>
          </button>
        ))}
      </div>
      <p className="ag-where">{app.where}</p>
      <div className="ag-live">
        <ol className="ag-steps">
          {app.steps.map((s, i) => (
            <li key={s}>
              <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>
                <i>{i + 1}</i>
                <span>{s}</span>
              </button>
            </li>
          ))}
        </ol>
        <AiConnectStage app={app} step={step} playing={playing} onPlay={setPlaying} onNext={() => setStep((n) => (n + 1) % app.steps.length)} />
      </div>
      <div className="ag-address">
        <span>Seznik address</span>
        <code>{SEZNIK_AI_ADDRESS}</code>
        <button type="button" onClick={() => copy(SEZNIK_AI_ADDRESS)}>
          {done === SEZNIK_AI_ADDRESS ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {done === SEZNIK_AI_ADDRESS ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}

/** Requests to copy into the AI, by the kind of work. */
export function AiPrompts() {
  const [id, setId] = useState(AI_PROMPTS[0].id);
  const { done, copy } = useCopied();
  const group = AI_PROMPTS.find((g) => g.id === id) ?? AI_PROMPTS[0];
  return (
    <div className="ag">
      <div className="ag-tabs" role="group" aria-label="Kind of work">
        {AI_PROMPTS.map((g) => (
          <button key={g.id} type="button" aria-pressed={g.id === id} onClick={() => setId(g.id)}>
            {g.title}
          </button>
        ))}
      </div>
      <ul className="ag-prompts">
        {group.prompts.map((p) => (
          <li key={p.ask}>
            <div>
              <b>{p.ask}</b>
              <span>You get: {p.get}</span>
            </div>
            <button type="button" aria-label={`Copy: ${p.ask}`} onClick={() => copy(p.ask)}>
              {done === p.ask ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} {done === p.ask ? 'Copied' : 'Copy'}
            </button>
          </li>
        ))}
      </ul>
      <ul className="ag-tips">
        {AI_TIPS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}
