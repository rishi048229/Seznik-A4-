import { ArrowLeft, CircleAlert, KeyRound, LoaderCircle, MessageSquareText, Printer, Receipt, RefreshCw, Sparkles } from '~/components/icons/glyph';
import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router';

import type { Status } from '@/lib/assistant/types';
import { getStatus } from '~/lib/assistant/api';
import { apiErrorText } from '~/lib/assistant/text';
import { signInHref, useMcpAccount } from '~/lib/mcp/account';
import { NotSetUp } from '~/pages/account/authUi';
import { ConnectForm } from './ConnectForm';
import { Workspace } from './Workspace';
import './assistant.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/**
 * /assistant: the Seznik Assistant, an AI chat that makes and edits GST bills with the user's OWN API key
 * (Claude, Gemini or ChatGPT). Signed-in only. Free plan: upgrade panel. No key yet: connect panel.
 * Connected: the Workspace (threads, chat, live A4 preview). Contract: backend/ASSISTANT.md.
 */
export function Assistant() {
  const account = useMcpAccount();
  const ready = account.state === 'ready';
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setStatus(await getStatus());
    } catch (e) {
      setError(apiErrorText(e));
    }
  }, []);

  useEffect(() => {
    if (ready) void load();
  }, [ready, load]);

  if (account.state === 'signed-out') return <Navigate to={signInHref()} replace />;

  let body;
  if (account.state === 'not-configured') {
    body = (
      <Center>
        <NotSetUp />
      </Center>
    );
  } else if (error && !status) {
    body = (
      <Center>
        <div className="asst-panel asst-panel-sm" role="alert">
          <StoryBox className="asst-panel-ico asst-ico-bad">
            <CircleAlert size={22} />
          </StoryBox>
          <h1>Could not open the assistant</h1>
          <p>{error}</p>
          <button type="button" className="asst-btn" onClick={() => void load()}>
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      </Center>
    );
  } else if (!status) {
    body = (
      <div className="asst-loading" role="status">
        <LoaderCircle size={20} className="asst-spin" /> Opening the assistant…
      </div>
    );
  } else if (!status.configured) {
    body = (
      <Center>
        <div className="asst-panel asst-panel-sm">
          <StoryBox className="asst-panel-ico">
            <MessageSquareText size={22} />
          </StoryBox>
          <h1>The assistant is not switched on yet</h1>
          <p>Seznik has not turned the assistant on for this server. Everything else works as usual. Check back soon.</p>
          <Link to="/workspace" className="asst-btn">
            Back to Workspace
          </Link>
        </div>
      </Center>
    );
  } else if (!status.allowed) {
    body = <Upgrade onCheck={load} />;
  } else if (!status.connection) {
    body = (
      <Center>
        <div className="asst-panel">
          <StoryBox className="asst-panel-ico">
            <KeyRound size={22} />
          </StoryBox>
          <h1>Connect your AI</h1>
          <p>The assistant runs on your own Claude, Gemini or ChatGPT account. Pick one and paste an API key from it. Seznik has no AI of its own.</p>
          <ConnectForm status={status} onSaved={setStatus} />
          <p className="asst-panel-foot">
            {status.usage.used} of {status.usage.limit} assistant messages used this month
          </p>
        </div>
      </Center>
    );
  } else {
    body = <Workspace status={status} setStatus={setStatus} reload={load} />;
  }

  return <MotionConfig reducedMotion="user">{body}</MotionConfig>;
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="asst-center">
      <Link to="/profile" className="asst-back">
        <ArrowLeft size={16} /> Me
      </Link>
      {children}
    </div>
  );
}

function Upgrade({ onCheck }: { onCheck: () => void }) {
  return (
    <Center>
      <div className="asst-panel asst-upgrade">
        <StoryBox className="asst-panel-ico asst-ico-sun">
          <Sparkles size={22} />
        </StoryBox>
        <span className="asst-eyebrow">Seznik Professional</span>
        <h1>The assistant is a Professional feature</h1>
        <p>Chat in plain words and the assistant makes and edits your GST bills, finds customers and past bills, and shows each bill ready to print.</p>
        <ul className="asst-perks">
          <li>
            <MessageSquareText size={17} /> <span><b>200 messages a month</b> on Professional and Business</span>
          </li>
          <li>
            <KeyRound size={17} /> <span><b>Your own AI</b>: connect Claude, Gemini or ChatGPT with your API key</span>
          </li>
          <li>
            <Receipt size={17} /> <span><b>Real bills</b>: saved to Bills, with CGST/SGST or IGST worked out</span>
          </li>
          <li>
            <Printer size={17} /> <span><b>One-tap print</b> on your Seznik printer</span>
          </li>
        </ul>
        <p className="asst-fine">Upgrade to Seznik Professional in the phone app (Me → Plan), then come back here.</p>
        <div className="asst-row">
          <button type="button" className="asst-btn" onClick={onCheck}>
            <RefreshCw size={15} /> Check again
          </button>
        </div>
      </div>
    </Center>
  );
}
