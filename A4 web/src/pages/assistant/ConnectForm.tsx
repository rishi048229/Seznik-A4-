import { Morph, ArrowUpRight, Eye, EyeOff, LoaderCircle, ShieldCheck } from '~/components/icons/glyph';
import { useId, useState } from 'react';

import type { ProviderId, Status } from '@/lib/assistant/types';
import { saveKey } from '~/lib/assistant/api';
import { apiErrorText } from '~/lib/assistant/text';
import { ProviderMark } from './parts';

const PLACEHOLDER: Record<ProviderId, string> = { anthropic: 'sk-ant-…', gemini: 'AIza…', openai: 'sk-…' };

/**
 * Pick Claude, Gemini or ChatGPT and paste the user's own API key. PUT /v1/assistant/key checks the key with
 * the provider before saving it; the new status comes back on success.
 */
export function ConnectForm({ status, onSaved, onCancel, submitLabel }: { status: Status; onSaved: (next: Status) => void; onCancel?: () => void; submitLabel?: string }) {
  const providers = status.providers;
  const [provider, setProvider] = useState<ProviderId>(status.connection?.provider ?? providers[0]?.id ?? 'anthropic');
  const [key, setKey] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fieldId = useId();
  const current = providers.find((p) => p.id === provider) ?? providers[0];
  const name = current?.name ?? 'your AI';

  const submit = async () => {
    if (busy || !key.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const next = await saveKey(provider, key.trim());
      setKey('');
      onSaved(next);
    } catch (e) {
      setError(apiErrorText(e, name));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="asst-connect"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}>
      <div className="asst-providers" role="radiogroup" aria-label="AI provider">
        {providers.map((p) => (
          <label key={p.id} className="asst-provider" data-on={p.id === provider}>
            <input
              type="radio"
              name="asst-provider"
              value={p.id}
              checked={p.id === provider}
              onChange={() => {
                setProvider(p.id);
                setError(null);
              }}
            />
            <ProviderMark id={p.id} size={34} />
            <span className="asst-provider-t">
              <b>{p.name}</b>
              <a href={p.keyUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                Get a key <ArrowUpRight size={12} />
              </a>
            </span>
          </label>
        ))}
      </div>

      <label className="asst-field" htmlFor={fieldId}>
        <span>{name} API key</span>
        <span className="asst-keybox" data-bad={!!error}>
          <input
            id={fieldId}
            type={show ? 'text' : 'password'}
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              if (error) setError(null);
            }}
            placeholder={PLACEHOLDER[provider]}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? `${fieldId}-err` : undefined}
          />
          <button type="button" className="asst-icon" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide key' : 'Show key'}>
            <Morph when={show} on={EyeOff} off={Eye} size={16} />
          </button>
        </span>
      </label>
      {error ? (
        <p className="asst-err" id={`${fieldId}-err`} role="alert">
          {error}
        </p>
      ) : null}

      <p className="asst-fine">
        <ShieldCheck size={14} /> Your key is stored encrypted and never shown again. Usage is billed to your own {name} account, not to Seznik.
      </p>

      <div className="asst-row">
        <button type="submit" className="asst-btn asst-btn-primary" disabled={busy || !key.trim()}>
          {busy ? <LoaderCircle size={15} className="asst-spin" /> : null} {busy ? `Checking with ${name}…` : (submitLabel ?? `Connect ${name}`)}
        </button>
        {onCancel ? (
          <button type="button" className="asst-btn asst-btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}
