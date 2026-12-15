import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Smartphone } from 'lucide-react';

import { TextField } from '~/components/ui';
import { CALLBACK_PATH, readCloudConfig } from '~/lib/sync/config';
import { cancelGooglePopup, signInWithGooglePopup, syncController, useSync } from '~/lib/sync/manager';
import { AuthCard, ErrorText, goNext, useAction } from './authUi';

const googleReady = Boolean(readCloudConfig()?.domain);

function GoogleButton({ action }: { action: ReturnType<typeof useAction> }) {
  const [waiting, setWaiting] = useState(false);
  const navigate = useNavigate();
  if (!googleReady) return null;
  return (
    <>
      <button
        type="button"
        className="btn btn-ghost btn-block"
        disabled={action.busy}
        onClick={() => {
          // The pop-up has to open straight from this click, so start it before anything else.
          const pending = signInWithGooglePopup();
          setWaiting(true);
          void action.run(() => pending).then((next) => {
            setWaiting(false);
            if (next) goNext(navigate, next);
          });
        }}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
          <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
          <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
          <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
          <path fill="#34A853" d="M24 48c6.5 0 12-2.1 16-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
        </svg>
        {waiting ? 'Waiting for Google…' : 'Continue with Google'}
      </button>
      {waiting ? (
        <button type="button" className="auth-link" onClick={() => cancelGooglePopup()}>
          Cancel Google sign-in
        </button>
      ) : null}
    </>
  );
}

/** /auth: sign in with email or phone and a password; links to every other way in. */
export function SignIn() {
  const sync = useSync();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();

  if (sync.ready && sync.mode === 'cloud' && sync.user) return <Navigate to="/account" replace />;

  const submit = () =>
    void action.run(async () => goNext(navigate, await syncController().signIn(identifier, password)));

  return (
    <AuthCard title="Sign in" caption="Sync your documents and designs between this website and your phone." back="/account">
      <form
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}>
        <TextField label="Email or mobile number" value={identifier} onChange={setIdentifier} placeholder="you@example.com" autoComplete="username" />
        <TextField label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
        <ErrorText message={action.error} />
        <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || !identifier.trim() || !password}>
          {action.busy ? 'Signing in…' : 'Sign in'}
        </button>
        <Link to="/auth/forgot" className="auth-link">
          Forgot password?
        </Link>
      </form>
      <div className="auth-divider">
        <span>or</span>
      </div>
      <div className="auth-form">
        <GoogleButton action={action} />
        <Link to="/auth/phone" className="btn btn-ghost btn-block">
          <Smartphone size={18} /> Use a mobile number
        </Link>
        {sync.devUser ? (
          <button type="button" className="btn btn-ghost btn-block" disabled={action.busy} onClick={() => void action.run(async () => goNext(navigate, await syncController().signInDevelopment()))}>
            Developer sign-in ({sync.devUser})
          </button>
        ) : null}
      </div>
      <p className="auth-switch">
        New here? <Link to="/auth/sign-up">Create an account</Link>
      </p>
      <p className="auth-switch">
        <Link to="/studio">Keep using this browser only</Link>
      </p>
    </AuthCard>
  );
}

/** /auth/sign-up: email and password; a code is emailed to confirm it. */
export function SignUp() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const action = useAction();
  const mismatch = again !== '' && again !== password;
  return (
    <AuthCard title="Create account" caption="One account for the website and the phone app." back="/auth">
      <form
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault();
          void action.run(async () => goNext(navigate, await syncController().signUpEmail(email, password)));
        }}>
        <TextField label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" />
        <TextField label="Password" type="password" value={password} onChange={setPassword} hint="at least 8 characters" autoComplete="new-password" />
        <TextField label="Repeat password" type="password" value={again} onChange={setAgain} autoComplete="new-password" />
        {mismatch ? <p className="auth-error">The two passwords are different.</p> : null}
        <ErrorText message={action.error} />
        <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || !email.trim() || password.length < 8 || password !== again}>
          {action.busy ? 'Creating…' : 'Create account'}
        </button>
      </form>
      <div className="auth-divider">
        <span>or</span>
      </div>
      <div className="auth-form">
        <GoogleButton action={action} />
        <Link to="/auth/phone" className="btn btn-ghost btn-block">
          <Smartphone size={18} /> Sign up with a mobile number
        </Link>
      </div>
      <p className="auth-switch">
        Already have an account? <Link to="/auth">Sign in</Link>
      </p>
    </AuthCard>
  );
}

/** /auth/verify: the code from the confirmation email. */
export function Verify() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const action = useAction();
  return (
    <AuthCard title="Check your email" caption="We sent a 6-digit code. Enter it to finish." back="/auth/sign-up">
      <form
        className="auth-form"
        onSubmit={(event) => {
          event.preventDefault();
          void action.run(async () => goNext(navigate, await syncController().confirmCode(code.trim())));
        }}>
        <TextField label="Code" value={code} onChange={setCode} placeholder="123456" autoComplete="one-time-code" />
        <ErrorText message={action.error} />
        {sent ? <p className="caption">{sent}</p> : null}
        <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || code.trim().length < 4}>
          {action.busy ? 'Checking…' : 'Confirm'}
        </button>
        <button
          type="button"
          className="auth-link"
          disabled={action.busy}
          onClick={() =>
            void action.run(async () => {
              const out = await syncController().resendCode();
              setSent(out.destination ? `A new code was sent to ${out.destination}.` : 'A new code was sent.');
            })
          }>
          Send the code again
        </button>
      </form>
    </AuthCard>
  );
}

/** /auth/phone: a mobile number and the SMS code (`?step=code`). */
export function PhoneSignIn() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const step = params.get('step') === 'code' ? 'code' : 'number';
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const action = useAction();
  return (
    <AuthCard title={step === 'code' ? 'Enter the code' : 'Mobile number'} caption={step === 'code' ? 'We sent you an SMS.' : 'We will text you a code. New numbers get an account automatically.'} back={step === 'code' ? '/auth/phone' : '/auth'}>
      {step === 'number' ? (
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            void action.run(async () => goNext(navigate, await syncController().startPhone(phone)));
          }}>
          <TextField label="Mobile number" type="tel" value={phone} onChange={setPhone} placeholder="98765 43210" hint="10 digits, or with +country code" autoComplete="tel" />
          <ErrorText message={action.error} />
          <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || phone.replace(/\D/g, '').length < 10}>
            {action.busy ? 'Sending…' : 'Send code'}
          </button>
        </form>
      ) : (
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            void action.run(async () => goNext(navigate, await syncController().verifyPhoneCode(code.trim())));
          }}>
          <TextField label="SMS code" value={code} onChange={setCode} placeholder="123456" autoComplete="one-time-code" />
          <ErrorText message={action.error} />
          {sent ? <p className="caption">{sent}</p> : null}
          <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || code.trim().length < 4}>
            {action.busy ? 'Checking…' : 'Sign in'}
          </button>
          <button
            type="button"
            className="auth-link"
            disabled={action.busy}
            onClick={() =>
              void action.run(async () => {
                await syncController().resendCode();
                setSent('A new code was sent.');
              })
            }>
            Send the code again
          </button>
        </form>
      )}
    </AuthCard>
  );
}

/** /auth/forgot: email or phone, then the code and a new password. */
export function Forgot() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [codeSent, setCodeSent] = useState<string | null>(null);
  const action = useAction();
  return (
    <AuthCard title="Reset password" caption={codeSent ? `Enter the code sent to ${codeSent} and a new password.` : 'We will send you a code.'} back="/auth">
      {codeSent === null ? (
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            void action.run(async () => {
              const next = await syncController().forgotPassword(identifier);
              setCodeSent(next.next === 'code' && next.destination ? next.destination : 'you');
            });
          }}>
          <TextField label="Email or mobile number" value={identifier} onChange={setIdentifier} autoComplete="username" />
          <ErrorText message={action.error} />
          <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || !identifier.trim()}>
            {action.busy ? 'Sending…' : 'Send code'}
          </button>
        </form>
      ) : (
        <form
          className="auth-form"
          onSubmit={(event) => {
            event.preventDefault();
            void action.run(async () => goNext(navigate, await syncController().confirmReset(code.trim(), password)));
          }}>
          <TextField label="Code" value={code} onChange={setCode} autoComplete="one-time-code" />
          <TextField label="New password" type="password" value={password} onChange={setPassword} hint="at least 8 characters" autoComplete="new-password" />
          <ErrorText message={action.error} />
          <button type="submit" className="btn btn-primary btn-block" disabled={action.busy || code.trim().length < 4 || password.length < 8}>
            {action.busy ? 'Saving…' : 'Set password and sign in'}
          </button>
        </form>
      )}
    </AuthCard>
  );
}

/** /auth/upload: first sign-in on a browser that already holds documents. */
export function Upload() {
  const navigate = useNavigate();
  const sync = useSync();
  const action = useAction();
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    void syncController()
      .engine.countLocal()
      .then((n) => alive && setCount(n))
      .catch(() => alive && setCount(0));
    return () => {
      alive = false;
    };
  }, []);
  if (sync.ready && sync.mode !== 'cloud') return <Navigate to="/auth" replace />;
  return (
    <AuthCard title="Upload what is on this browser?" caption="This browser already has saved documents, designs and settings." back="/account">
      <div className="auth-form">
        <p className="small">
          {count === null ? 'Counting…' : `${count} item${count === 1 ? '' : 's'} found.`} Uploading puts them in your account so they show up on your phone and any other browser. Nothing on this browser is removed.
        </p>
        <ErrorText message={action.error} />
        <button
          type="button"
          className="btn btn-primary btn-block"
          disabled={action.busy}
          onClick={() =>
            void action.run(async () => {
              await syncController().uploadLocalAndSync();
              navigate('/account', { replace: true });
            })
          }>
          {action.busy ? 'Uploading…' : 'Upload and sync'}
        </button>
        <button type="button" className="btn btn-ghost btn-block" disabled={action.busy} onClick={() => navigate('/account', { replace: true })}>
          Not now — sync only new changes
        </button>
      </div>
    </AuthCard>
  );
}

/**
 * /auth/callback: Google sends the person back here, inside the pop-up. The address (with the
 * one-time code) goes to the window that started the sign-in; this page then closes itself.
 */
export function AuthCallback() {
  const [state, setState] = useState<'working' | 'done' | 'orphan'>('working');
  useEffect(() => {
    if (!window.location.search && !window.location.hash) {
      // Opened directly, with nothing from Google.
      const t = setTimeout(() => setState('orphan'), 0);
      return () => clearTimeout(t);
    }
    const url = window.location.href;
    const channel = new BroadcastChannel('a4-auth');
    channel.postMessage({ url });
    const t = setTimeout(() => {
      window.history.replaceState(null, '', CALLBACK_PATH);
      setState('done');
      window.close();
    }, 300);
    return () => {
      clearTimeout(t);
      channel.close();
    };
  }, []);
  return (
    <div className="auth-page">
      <div className="glass-card auth-card auth-empty fade-in">
        {state === 'orphan' ? (
          <>
            <b>Nothing to finish here</b>
            <p className="small muted">Start from the sign-in page.</p>
            <Link to="/auth" className="btn btn-primary btn-sm">
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <b>{state === 'done' ? 'You can close this window' : 'Finishing sign-in…'}</b>
            <p className="small muted">Go back to the Seznik tab; it will continue by itself.</p>
          </>
        )}
      </div>
    </div>
  );
}
