import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';

import { indianMobile, passwordProblem } from '@/lib/sync/core/identity';
import { AuthScene } from '~/components/auth-scene/AuthScene';
import { CodeBoxes, GhostButton, OrDivider, PasswordField, SceneButton, SceneField, SceneFoot, SceneLink, SceneNote, StrengthMeter } from '~/components/auth-scene/fields';
import { GoogleG, PhoneIcon } from '~/components/auth-scene/parts';
import { GOOGLE_RETURN_PATH } from '~/lib/sync/config';
import { cancelGooglePopup, signInWithGooglePopup, syncController, useCapabilities, useSync } from '~/lib/sync/manager';
import { AuthCard, ErrorText, goNext, nextKind, rememberNext, safeNext, takeNext, useAction, useFinish } from './authUi';

type Finish = ReturnType<typeof useFinish>['finish'];

/** Shown only when the server has Google set up and this build has a Google client id. */
function GoogleButton({ action, google, finish }: { action: ReturnType<typeof useAction>; google: boolean; finish: Finish }) {
  const [waiting, setWaiting] = useState(false);
  const navigate = useNavigate();
  if (!google) return null;
  return (
    <>
      <GhostButton
        disabled={action.busy}
        onClick={() => {
          // The pop-up has to open straight from this click, so start it before anything else.
          const pending = signInWithGooglePopup();
          setWaiting(true);
          void action.run(async () => {
            const next = await pending;
            setWaiting(false);
            await finish(nextKind(next), () => goNext(navigate, next));
          }).then(() => setWaiting(false));
        }}>
        <GoogleG />
        {waiting ? 'Waiting for Google…' : 'Continue with Google'}
      </GhostButton>
      {waiting ? (
        <SceneFoot>
          <SceneLink onClick={() => cancelGooglePopup()}>Cancel Google sign-in</SceneLink>
        </SceneFoot>
      ) : null}
    </>
  );
}

function DeveloperButton({ action, finish }: { action: ReturnType<typeof useAction>; finish: Finish }) {
  const sync = useSync();
  const navigate = useNavigate();
  if (!sync.devUser) return null;
  return (
    <GhostButton
      disabled={action.busy}
      onClick={() =>
        void action.run(async () => {
          const next = await syncController().signInDevelopment();
          await finish(nextKind(next), () => goNext(navigate, next));
        })
      }>
      Developer sign-in ({sync.devUser})
    </GhostButton>
  );
}

/** /auth/password: email or mobile number and a password. */
export function PasswordSignIn() {
  const sync = useSync();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const action = useAction();
  const { done, finish } = useFinish();
  // Asks the server which sign-in methods it has set up, so a button never leads to "not available".
  const { caps, google } = useCapabilities();
  // `/auth?next=/connect/authorize?request=…`: come back to that page after signing in.
  const [params] = useSearchParams();
  const nextParam = params.get('next');
  useEffect(() => rememberNext(nextParam), [nextParam]);

  if (sync.ready && sync.mode === 'cloud' && sync.user && !done && !action.busy) return <Navigate to={safeNext(nextParam) ?? '/workspace'} replace />;

  const submit = () =>
    void action.run(async () => {
      const next = await syncController().signIn(identifier, password);
      await finish(nextKind(next), () => goNext(navigate, next));
    });

  return (
    <AuthCard title="Use your password" caption="The account from the phone app works here too." back={caps?.phone ? '/auth' : '/'} busy={action.busy} error={action.error} done={done}>
      <form
        className="as-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}>
        <SceneField label="Email or mobile number" value={identifier} onChange={setIdentifier} placeholder="you@example.com" autoComplete="username" inputMode="email" />
        <PasswordField label="Password" value={password} onChange={setPassword} placeholder="Your password" autoComplete="current-password" />
        <div className="as-row-end">
          <SceneLink to="/auth/forgot">Forgot password?</SceneLink>
        </div>
        <ErrorText message={action.error} />
        <SceneButton busy={action.busy} disabled={!identifier.trim() || !password}>
          Sign in
        </SceneButton>
      </form>
      {google || caps?.phone || sync.devUser ? <OrDivider /> : null}
      <GoogleButton action={action} google={google} finish={finish} />
      {caps?.phone ? (
        <GhostButton to="/auth">
          <PhoneIcon /> Use a code by SMS instead
        </GhostButton>
      ) : null}
      <DeveloperButton action={action} finish={finish} />
      <span className="as-spacer" />
      <SceneFoot>
        New here? <Link to="/auth/sign-up">Create an account with email</Link>
      </SceneFoot>
    </AuthCard>
  );
}

/** /auth/sign-up: email, mobile number and password. The email gets a code first, then the number gets one by SMS. */
export function SignUp() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const action = useAction();
  const { done, finish } = useFinish();
  const { caps, google } = useCapabilities();
  const [params] = useSearchParams();
  const nextParam = params.get('next');
  useEffect(() => rememberNext(nextParam), [nextParam]);
  // Without SMS on the server there is only the email to confirm.
  const askPhone = !caps || caps.phone;
  const phoneProblem = phone.replace(/\D/g, '').length >= 10 && !indianMobile(phone) ? 'Enter a 10-digit Indian mobile number.' : null;
  const mismatch = again !== '' && again !== password;
  const problem = password ? passwordProblem(password) : null;
  return (
    <AuthCard title="Create account" caption={askPhone ? 'Free, for the website and the phone app. We send a code to your email, then one to your mobile.' : 'Free. One account for the website and the phone app.'} back="/auth" busy={action.busy} error={action.error} done={done} doneTitle="Code sent" doneSub="Check your email for a 6-digit code.">
      <form
        className="as-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void action.run(async () => {
            const next = await syncController().signUpEmail(email, password, askPhone ? phone : undefined);
            await finish(nextKind(next), () => goNext(navigate, next));
          });
        }}>
        <SceneField label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" autoComplete="email" inputMode="email" />
        {askPhone ? <SceneField label="Mobile number" type="tel" value={phone} onChange={setPhone} placeholder="98765 43210" autoComplete="tel" inputMode="tel" error={phoneProblem} /> : null}
        <div>
          <PasswordField label="Password" value={password} onChange={setPassword} placeholder="At least 8 characters" autoComplete="new-password" hint={problem ?? undefined} />
          <StrengthMeter password={password} />
        </div>
        <PasswordField label="Repeat password" value={again} onChange={setAgain} autoComplete="new-password" error={mismatch ? 'The two passwords are different.' : null} />
        <ErrorText message={action.error} />
        <SceneButton busy={action.busy} disabled={!email.trim() || (askPhone && !indianMobile(phone)) || !!problem || !password || password !== again}>
          Create account
        </SceneButton>
      </form>
      {google || caps?.phone ? <OrDivider /> : null}
      <GoogleButton action={action} google={google} finish={finish} />
      {caps?.phone ? (
        <GhostButton to="/auth">
          <PhoneIcon /> Use only a mobile number
        </GhostButton>
      ) : null}
      <span className="as-spacer" />
      <SceneFoot>
        Already have an account? <Link to="/auth">Sign in</Link>
      </SceneFoot>
    </AuthCard>
  );
}

/** /auth/verify: the code from the confirmation email. The password is only asked for again if it was lost in between. */
export function Verify() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  const action = useAction();
  const { done, finish } = useFinish();
  const controller = syncController();
  const needsPassword = controller.verifyNeedsPassword();
  const email = controller.pendingEmail();
  const confirm = (value: string) =>
    void action.run(async () => {
      const next = await controller.confirmCode(value, password || undefined);
      await finish(nextKind(next), () => goNext(navigate, next));
    });
  return (
    <AuthCard
      title="Check your email"
      caption={email ? `We sent a 6-digit code to ${email}. Enter it to finish.` : 'We sent a 6-digit code. Enter it to finish.'}
      back="/auth/sign-up"
      busy={action.busy}
      error={action.error}
      done={done}>
      <form
        className="as-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          confirm(code);
        }}>
        <CodeBoxes
          value={code}
          onChange={(raw) => {
            const value = raw.replace(/\D/g, '').slice(0, 6);
            setCode(value);
            // The sixth digit checks it, unless the password still has to be typed.
            if (value.length === 6 && value !== code && !needsPassword) confirm(value);
          }}
          disabled={action.busy}
        />
        {needsPassword ? <PasswordField label="Your password" value={password} onChange={setPassword} hint="The one you chose when you created the account." autoComplete="current-password" /> : null}
        <ErrorText message={action.error} />
        {sent ? <SceneNote>{sent}</SceneNote> : null}
        <SceneButton busy={action.busy} disabled={code.trim().length < 6 || (needsPassword && !password)}>
          Confirm
        </SceneButton>
      </form>
      <SceneFoot>
        Didn’t get it?{' '}
        <SceneLink
          disabled={action.busy}
          onClick={() =>
            void action.run(async () => {
              const out = await controller.resendCode();
              setSent(out.destination ? `A new code was sent to ${out.destination}.` : 'A new code was sent.');
            })
          }>
          Send the code again
        </SceneLink>
      </SceneFoot>
    </AuthCard>
  );
}

/** /auth: a mobile number first (new numbers get an account), with Google and the password as other ways in. */
export function SignIn() {
  const sync = useSync();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const action = useAction();
  const { done, finish } = useFinish();
  const { caps, google } = useCapabilities();
  // `/auth?next=/connect/authorize?request=…`: come back to that page after signing in.
  const [params] = useSearchParams();
  const nextParam = params.get('next');
  useEffect(() => rememberNext(nextParam), [nextParam]);

  if (sync.ready && sync.mode === 'cloud' && sync.user && !done && !action.busy) return <Navigate to={safeNext(nextParam) ?? '/workspace'} replace />;
  // This server cannot send SMS codes: the password page is the way in.
  if (caps && !caps.phone) return <PasswordSignIn />;

  return (
    <AuthCard
      title="Sign in"
      caption={safeNext(nextParam)?.startsWith('/connect/') ? 'Sign in to continue.' : 'Enter your mobile number. We text you a code. New here? Your free account is made for you.'}
      back="/"
      busy={action.busy}
      error={action.error}
      done={done}
      doneTitle={done === 'sent' ? 'Code sent' : undefined}
      doneSub={done === 'sent' ? 'Check your SMS.' : undefined}>
      <form
        className="as-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void action.run(async () => {
            const next = await syncController().startPhone(phone);
            await finish(nextKind(next), () => goNext(navigate, next));
          });
        }}>
        <SceneField label="Mobile number" type="tel" value={phone} onChange={setPhone} placeholder="98765 43210" autoComplete="tel" inputMode="tel" />
        <ErrorText message={action.error} />
        <SceneButton busy={action.busy} disabled={phone.replace(/\D/g, '').length < 10}>
          Send code
        </SceneButton>
      </form>
      <OrDivider />
      <GoogleButton action={action} google={google} finish={finish} />
      <GhostButton to="/auth/password">Use email and password</GhostButton>
      <DeveloperButton action={action} finish={finish} />
    </AuthCard>
  );
}

/** Seconds before another SMS can be asked for (the server refuses sooner than this). */
const RESEND_AFTER = 60;

/** /auth/phone?step=code: the SMS code. The sixth digit checks it. */
export function PhoneCode() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [code, setCode] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  /** Create account: the email is confirmed, this is the second code. */
  const [signup, setSignup] = useState(() => syncController().signupPhone());
  const [wait, setWait] = useState(signup?.problem ? 0 : RESEND_AFTER);
  /** The other number being typed (Create account only). */
  const [other, setOther] = useState<string | null>(null);
  const action = useAction();
  const { done, finish } = useFinish();
  useEffect(() => {
    const tick = setInterval(() => setWait((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(tick);
  }, []);
  // Without a number there is nothing to check (an old link, or the page was opened again).
  if (params.get('step') !== 'code') return <Navigate to="/auth" replace />;

  const check = (value: string) =>
    void action.run(async () => {
      try {
        const next = await syncController().verifyPhoneCode(value);
        await finish(nextKind(next), () => goNext(navigate, next));
      } catch (error) {
        setCode('');
        throw error;
      }
    });
  const type = (raw: string) => {
    const value = raw.replace(/\D/g, '').slice(0, 6);
    setCode(value);
    if (value.length === 6 && value !== code) check(value);
  };
  const sentAgain = (to?: string) => {
    setSignup(syncController().signupPhone());
    setOther(null);
    setCode('');
    setSent(to ? `A new code was sent to ${to}.` : 'A new code was sent.');
    setWait(RESEND_AFTER);
  };
  const caption = !signup
    ? 'We sent it by SMS. It is checked as soon as you type the last digit.'
    : signup.to
      ? `Your email is confirmed. Now type the code we sent by SMS to ${signup.to}.`
      : 'Your email is confirmed. Your mobile number is next.';
  return (
    <AuthCard title={signup ? 'Confirm your mobile' : 'Enter the code'} caption={caption} back="/auth" screenKey="phone-code" busy={action.busy} error={action.error} done={done}>
      <form
        className="as-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (other !== null) {
            if (indianMobile(other)) void action.run(async () => sentAgain((await syncController().changeSignupPhone(other)).destination));
          } else if (code.length === 6) check(code);
        }}>
        <CodeBoxes label="SMS code" value={code} onChange={type} disabled={action.busy} />
        <ErrorText message={action.error ?? (sent ? null : (signup?.problem ?? null))} />
        {sent ? <SceneNote>{sent}</SceneNote> : null}
        {other === null ? (
          <SceneButton busy={action.busy} disabled={code.length < 6}>
            {signup ? 'Confirm' : 'Sign in'}
          </SceneButton>
        ) : (
          <>
            <SceneField label="Your mobile number" type="tel" value={other} onChange={setOther} placeholder="98765 43210" autoComplete="tel" inputMode="tel" />
            <SceneButton busy={action.busy} disabled={!indianMobile(other)}>
              Send the code to this number
            </SceneButton>
          </>
        )}
        <SceneFoot>
          {wait > 0 ? (
            <span>Send the code again in {wait} s</span>
          ) : (
            <SceneLink
              disabled={action.busy}
              onClick={() =>
                void action.run(async () => {
                  sentAgain((await syncController().resendCode()).destination);
                })
              }>
              Send the code again
            </SceneLink>
          )}
        </SceneFoot>
        <SceneFoot>
          {!signup ? (
            <Link to="/auth">Change the number</Link>
          ) : other === null ? (
            <SceneLink disabled={action.busy} onClick={() => setOther('')}>
              Change the number
            </SceneLink>
          ) : (
            <SceneLink onClick={() => setOther(null)}>Keep the number</SceneLink>
          )}
        </SceneFoot>
      </form>
    </AuthCard>
  );
}

/** /auth/forgot: the account's email, then the emailed code and a new password. */
export function Forgot() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [codeSent, setCodeSent] = useState<string | null>(null);
  const action = useAction();
  const { done, finish } = useFinish();
  const problem = password ? passwordProblem(password) : null;
  return (
    <AuthCard
      title="Reset password"
      caption={codeSent ? `Enter the code sent to ${codeSent} and a new password.` : 'We will send you a code.'}
      back="/auth"
      screenKey={codeSent === null ? 'forgot-email' : 'forgot-code'}
      busy={action.busy}
      error={action.error}
      done={done}
      doneTitle={done === 'sent' ? 'Code sent' : undefined}
      doneSub={done === 'sent' ? 'Check your email.' : undefined}>
      {codeSent === null ? (
        <form
          className="as-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void action.run(async () => {
              const next = await syncController().forgotPassword(identifier);
              await finish('sent', () => setCodeSent(next.next === 'code' && next.destination ? next.destination : 'you'));
            });
          }}>
          <SceneField label="Email" type="email" value={identifier} onChange={setIdentifier} placeholder="you@example.com" autoComplete="email" inputMode="email" />
          <ErrorText message={action.error} />
          <SceneButton busy={action.busy} disabled={!identifier.trim()}>
            Send code
          </SceneButton>
          <SceneFoot>
            Remembered it? <Link to="/auth">Back to sign in</Link>
          </SceneFoot>
        </form>
      ) : (
        <form
          className="as-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void action.run(async () => {
              const next = await syncController().confirmReset(code.trim(), password);
              await finish(nextKind(next), () => goNext(navigate, next));
            });
          }}>
          <CodeBoxes value={code} onChange={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))} disabled={action.busy} />
          <div>
            <PasswordField label="New password" value={password} onChange={setPassword} placeholder="At least 8 characters" autoComplete="new-password" hint={problem ?? undefined} />
            <StrengthMeter password={password} />
          </div>
          <ErrorText message={action.error} />
          <SceneButton busy={action.busy} disabled={code.trim().length < 6 || !!passwordProblem(password)}>
            Set password and sign in
          </SceneButton>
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
    <AuthCard title="Upload what is on this browser?" caption="This browser already has saved documents, designs and settings." back="/account" busy={action.busy} error={action.error}>
      <SceneNote>
        {count === null ? 'Counting…' : `${count} item${count === 1 ? '' : 's'} found.`} Uploading puts them in your account so they show up on your phone and any other browser. Nothing in this browser is removed.
      </SceneNote>
      <ErrorText message={action.error} />
      <SceneButton
        type="button"
        busy={action.busy}
        onClick={() =>
          void action.run(async () => {
            await syncController().uploadLocalAndSync();
            navigate(takeNext(), { replace: true });
          })
        }>
        Upload and sync
      </SceneButton>
      <GhostButton disabled={action.busy} onClick={() => navigate(takeNext(), { replace: true })}>
        Not now — sync only new changes
      </GhostButton>
    </AuthCard>
  );
}

/**
 * /auth/google-return: Google sends the person back here with an ID token in the address fragment.
 *  - from the website's pop-up (state "web.…"): the address goes to the window that started the sign-in over a
 *    BroadcastChannel and this window closes;
 *  - from the phone app (state "app.…"): the browser is sent on to a4app://auth/callback, which the app is
 *    waiting for.
 * The token stays in the address only; nothing is stored and the fragment is removed right away.
 */
export function GoogleReturn() {
  const [state, setState] = useState<'working' | 'done' | 'app' | 'orphan'>('working');
  const [appUrl, setAppUrl] = useState('');
  useEffect(() => {
    const hash = window.location.hash;
    const search = window.location.search;
    if (!hash && !search) {
      const t = setTimeout(() => setState('orphan'), 0);
      return () => clearTimeout(t);
    }
    const href = window.location.href;
    const params = new URLSearchParams((hash.startsWith('#') ? hash.slice(1) : hash) || search.slice(1));
    const target = (params.get('state') ?? '').startsWith('app.') ? 'app' : 'web';
    window.history.replaceState(null, '', GOOGLE_RETURN_PATH);
    if (target === 'app') {
      const idToken = params.get('id_token');
      const error = params.get('error');
      const forward = `a4app://auth/callback?${idToken ? `id_token=${encodeURIComponent(idToken)}` : `error=${encodeURIComponent(error ?? 'failed')}`}&state=${encodeURIComponent(params.get('state') ?? '')}`;
      const t = setTimeout(() => {
        setAppUrl(forward);
        setState('app');
        window.location.replace(forward);
      }, 0);
      return () => clearTimeout(t);
    }
    const channel = new BroadcastChannel('a4-auth');
    channel.postMessage({ url: href });
    const t = setTimeout(() => {
      setState('done');
      window.close();
    }, 300);
    return () => {
      clearTimeout(t);
      channel.close();
    };
  }, []);
  const title = state === 'orphan' ? 'Nothing to finish here' : state === 'app' ? 'Opening the app…' : state === 'done' ? 'You can close this window' : 'Finishing sign-in…';
  const sub = state === 'orphan' ? 'Start from the sign-in page.' : state === 'app' ? 'If nothing happens, tap the button.' : 'Go back to the Seznik tab; it will continue by itself.';
  return (
    <div className="auth-scene-page fade-in">
      <AuthScene screenKey={`google-${state}`} title={title} sub={sub} busy={state === 'working'}>
        {state === 'orphan' ? (
          <GhostButton to="/auth">Go to sign in</GhostButton>
        ) : state === 'app' ? (
          <a href={appUrl} className="as-btn-ghost">
            Open the app
          </a>
        ) : null}
      </AuthScene>
    </div>
  );
}
