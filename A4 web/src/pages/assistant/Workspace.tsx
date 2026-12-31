import {
  ArrowLeft,
  ArrowUp,
  ExternalLink,
  FileText,
  History,
  Info,
  KeyRound,
  Menu,
  MessageSquare,
  Plus,
  Receipt,
  RotateCw,
  Search,
  Settings2,
  Square,
  Trash2,
  Unplug,
  Users,
  X,
} from '~/components/icons/glyph';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Link } from 'react-router';

import { MESSAGE_MAX, type Card, type DisplayMessage, type Status, type Thread } from '@/lib/assistant/types';
import { billTitle } from '@/lib/bills/bill-html';
import { rupees } from '@/lib/bills/gst';
import { PrintBar, useDirectPrint, useToast } from '~/components/ui';
import { AssistantApiError, chat, deleteThread, getThread, isAbort, listThreads, removeKey, setModel } from '~/lib/assistant/api';
import { apiErrorText, providerName, streamErrorText, timeAgo, type InlineAction } from '~/lib/assistant/text';
import { confirm } from '~/lib/dialog';
import { addJob } from '~/lib/jobs';
import { printHtml } from '~/lib/print';
import { BillPreview } from '~/mcp-app/BillPreview';
import { ConnectForm } from './ConnectForm';
import { BillCard, billsHref, cardName, ProviderMark, RichText, ToolChip, useCardHtml, type ToolChipData } from './parts';

type UiMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  tools: ToolChipData[];
  cards: Card[];
  streaming?: boolean;
  stopped?: boolean;
  error?: { text: string; action?: InlineAction };
  note?: string;
};

type Tab = 'chats' | 'chat' | 'preview';

const STARTERS = [
  { icon: Receipt, label: 'GST invoice', prompt: 'Make a GST invoice for Sharma Traders: 4 reams of A4 paper at ₹300, 12% GST' },
  { icon: Search, label: 'Find bills', prompt: 'Show my bills from this week and the total' },
  { icon: FileText, label: 'Estimate', prompt: 'Make an estimate for Patil Medical: 50 visiting cards at ₹2 each, no GST' },
  { icon: Users, label: 'Customers', prompt: 'Which customers did I bill the most this month?' },
];

function fromDisplay(m: DisplayMessage): UiMessage {
  return {
    id: m.id,
    role: m.role,
    text: m.text ?? '',
    tools: (m.tools ?? []).map((t, i) => ({ id: `${m.id}-t${i}`, name: t.name, label: t.label, status: t.ok ? 'done' : 'error' })),
    cards: m.cards ?? [],
  };
}

function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

let localSeq = 0;

export function Workspace({ status, setStatus, reload }: { status: Status; setStatus: Dispatch<SetStateAction<Status | null>>; reload: () => Promise<void> }) {
  const conn = status.connection!;
  const ai = providerName(status, conn.provider);
  const wide = useMedia('(min-width: 1280px)');
  const narrow = useMedia('(max-width: 759px)');

  const [tab, setTab] = useState<Tab>('chat');
  const [drawer, setDrawer] = useState(false);
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [loadingThread, setLoadingThread] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [connect, setConnect] = useState<null | 'change' | 'reconnect'>(null);
  const [settings, setSettings] = useState(false);
  const [modelBusy, setModelBusy] = useState(false);
  const [previewBadge, setPreviewBadge] = useState(false);
  const [printingKey, setPrintingKey] = useState<string | null>(null);
  const [toast, showToast] = useToast();
  const { printDirect, support } = useDirectPrint();

  const abortRef = useRef<AbortController | null>(null);
  const streamingRef = useRef(false);
  const openingRef = useRef<string | null>(null);
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const thread = threads?.find((t) => t.id === threadId) ?? null;
  const modelChanged = !!thread && (thread.provider !== conn.provider || thread.model !== conn.model);
  const title = thread?.title || (messages.length ? 'New chat' : 'New chat');

  const refreshThreads = useCallback(async () => {
    try {
      setThreads(await listThreads());
    } catch (e) {
      setThreads((t) => t ?? []);
      showToast(apiErrorText(e, ai));
    }
  }, [ai, showToast]);

  useEffect(() => {
    void refreshThreads();
    return () => abortRef.current?.abort();
    // Load once; the list is kept up to date from the stream after that.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (tab === 'preview') setPreviewBadge(false);
  }, [tab]);

  /* --------------------------------------------------------------- cards */

  const allCards = useMemo(() => messages.flatMap((m) => m.cards.map((card, i) => ({ key: `${m.id}:${i}`, card }))), [messages]);
  const current = allCards.find((c) => c.key === selected) ?? allCards[allCards.length - 1] ?? null;

  const preview = (key: string) => {
    setSelected(key);
    if (narrow) setTab('preview');
  };

  const printCard = async (key: string, card: Card, html: string) => {
    const name = cardName(card);
    if (!support.any) {
      // No Web Serial / Web Bluetooth here: the browser's print dialog, like Bills' "Print…".
      addJob({ title: name, kind: 'invoice', html });
      printHtml(html, name);
      return;
    }
    setPrintingKey(key);
    try {
      await printDirect(html, name, 'invoice', showToast);
    } finally {
      setPrintingKey(null);
    }
  };

  /* ---------------------------------------------------------------- chat */

  const stop = () => abortRef.current?.abort();

  const newChat = useCallback(() => {
    abortRef.current?.abort();
    openingRef.current = null;
    setThreadId(null);
    setMessages([]);
    setSelected(null);
    setLoadingThread(false);
    setDrawer(false);
    setTab('chat');
    if (!window.matchMedia('(pointer: coarse)').matches) setTimeout(() => inputRef.current?.focus(), 30);
  }, []);

  const openThread = async (id: string) => {
    abortRef.current?.abort();
    openingRef.current = id;
    setThreadId(id);
    setSelected(null);
    setMessages([]);
    setLoadingThread(true);
    setDrawer(false);
    setTab('chat');
    try {
      const d = await getThread(id);
      if (openingRef.current !== id) return;
      setMessages(d.messages.map(fromDisplay));
    } catch (e) {
      if (openingRef.current !== id) return;
      showToast(apiErrorText(e, ai));
      if (e instanceof AssistantApiError && e.code === 'not_found') {
        setThreads((list) => list?.filter((t) => t.id !== id) ?? list);
        newChat();
      }
    } finally {
      if (openingRef.current === id) setLoadingThread(false);
    }
  };

  const removeThread = async (t: Thread) => {
    const yes = await confirm({ title: 'Delete this chat?', message: `“${t.title || 'New chat'}” is deleted for good. Bills it made stay in Bills.`, confirmLabel: 'Delete chat', cancelLabel: 'Keep it', tone: 'danger' });
    if (!yes) return;
    try {
      await deleteThread(t.id);
      setThreads((list) => list?.filter((x) => x.id !== t.id) ?? list);
      if (t.id === threadId) newChat();
    } catch (e) {
      showToast(apiErrorText(e, ai));
    }
  };

  const send = async (raw: string, opts: { fresh?: boolean; note?: string } = {}) => {
    const text = raw.trim();
    if (!text || streamingRef.current) return;
    const fresh = !!opts.fresh || modelChanged;
    const note = opts.note ?? (fresh && threadId ? `You switched to ${conn.model}, so this is a new chat.` : undefined);
    const n = ++localSeq;
    const uid = `local-u${n}`;
    const aid = `local-a${n}`;
    if (fresh) {
      openingRef.current = null;
      setThreadId(null);
      setSelected(null);
    }
    setMessages((prev) => [
      ...(fresh ? [] : prev),
      { id: uid, role: 'user', text, tools: [], cards: [] },
      { id: aid, role: 'assistant', text: '', tools: [], cards: [], streaming: true, note },
    ]);
    streamingRef.current = true;
    setStreaming(true);
    setTab('chat');
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const patch = (fn: (m: UiMessage) => UiMessage) => setMessages((prev) => prev.map((m) => (m.id === aid ? fn(m) : m)));
    let finished = false;
    let restart = false;
    let started: string | null = null;

    try {
      await chat(
        { threadId: fresh ? undefined : (threadId ?? undefined), message: text },
        {
          signal: ctrl.signal,
          onEvent: (e) => {
            if (ctrl.signal.aborted) return;
            switch (e.type) {
              case 'thread': {
                started = e.id;
                openingRef.current = e.id;
                setThreadId(e.id);
                // The message counts toward the month once the stream starts; `done` brings the exact number.
                setStatus((s) => (s ? { ...s, usage: { ...s.usage, used: s.usage.used + 1 } } : s));
                const now = Date.now();
                setThreads((list) => {
                  const rest = (list ?? []).filter((t) => t.id !== e.id);
                  const old = list?.find((t) => t.id === e.id);
                  const provider = (e.provider || conn.provider) as Thread['provider'];
                  return [{ id: e.id, title: e.title || old?.title || text.slice(0, 60), provider, model: e.model || conn.model, createdAt: old?.createdAt ?? now, updatedAt: now }, ...rest];
                });
                break;
              }
              case 'text':
                patch((m) => ({ ...m, text: m.text + e.delta }));
                break;
              case 'tool':
                patch((m) => {
                  const has = m.tools.some((t) => t.id === e.id);
                  const chip = { id: e.id, name: e.name, label: e.label, status: e.status };
                  return { ...m, tools: has ? m.tools.map((t) => (t.id === e.id ? chip : t)) : [...m.tools, chip] };
                });
                break;
              case 'card':
                patch((m) => ({ ...m, cards: [...m.cards, e.card] }));
                setSelected(null);
                if (tabRef.current !== 'preview') setPreviewBadge(true);
                break;
              case 'done':
                finished = true;
                patch((m) => ({ ...m, streaming: false }));
                if (e.usage.used >= 0) setStatus((s) => (s ? { ...s, usage: { ...s.usage, used: e.usage.used, limit: e.usage.limit } } : s));
                break;
              case 'error':
                finished = true;
                patch((m) => ({ ...m, streaming: false, error: streamErrorText(e.code, ai) }));
                break;
            }
          },
        },
      );
      if (!finished && !ctrl.signal.aborted) patch((m) => ({ ...m, streaming: false, error: { text: 'The answer stopped before it finished. Try again.', action: 'retry' } }));
      else if (ctrl.signal.aborted) patch((m) => ({ ...m, streaming: false, stopped: true }));
    } catch (err) {
      if (ctrl.signal.aborted || isAbort(err)) {
        patch((m) => ({ ...m, streaming: false, stopped: true }));
      } else if (err instanceof AssistantApiError && err.code === 'thread_model_changed' && !opts.fresh) {
        restart = true;
        setMessages((prev) => prev.filter((m) => m.id !== uid && m.id !== aid));
      } else {
        const code = err instanceof AssistantApiError ? err.code : '';
        const action: InlineAction | undefined = code === 'not_found' ? 'new-chat' : code === 'rate_limited' || code === 'network' || code === 'server' ? 'retry' : code === 'no_key' ? 'reconnect' : undefined;
        patch((m) => ({ ...m, streaming: false, error: { text: apiErrorText(err, ai), action } }));
        if (code === 'plan_required' || code === 'assistant_off' || code === 'no_key') void reload();
        if (code === 'limit_reached') setStatus((s) => (s ? { ...s, usage: { ...s.usage, used: Math.max(s.usage.used, s.usage.limit) } } : s));
        if (code === 'not_found') void refreshThreads();
      }
    } finally {
      if (abortRef.current === ctrl) abortRef.current = null;
      streamingRef.current = false;
      setStreaming(false);
      if (started) {
        const id = started;
        setThreads((list) => list?.map((t) => (t.id === id ? { ...t, updatedAt: Date.now() } : t)) ?? list);
      }
    }
    if (restart) await send(text, { fresh: true, note: `The model changed to ${conn.model}, so this is a new chat.` });
  };

  const retry = (assistantId: string) => {
    const i = messages.findIndex((m) => m.id === assistantId);
    const prompt = i > 0 && messages[i - 1].role === 'user' ? messages[i - 1].text : '';
    if (!prompt) return;
    setMessages((prev) => prev.filter((_, j) => j !== i && j !== i - 1));
    void send(prompt);
  };

  const onAction = (action: InlineAction, messageId: string) => {
    if (action === 'reconnect') setConnect('reconnect');
    else if (action === 'new-chat') newChat();
    else retry(messageId);
  };

  /* ------------------------------------------------------------ settings */

  const changeModel = async (model: string) => {
    if (model === conn.model) return;
    setModelBusy(true);
    try {
      setStatus(await setModel(model));
    } catch (e) {
      showToast(apiErrorText(e, ai));
    } finally {
      setModelBusy(false);
    }
  };

  const disconnect = async () => {
    setSettings(false);
    const yes = await confirm({
      title: `Remove your ${ai} key?`,
      message: 'The assistant stops working until you connect a key again. Your chats and bills are kept.',
      confirmLabel: 'Remove key',
      cancelLabel: 'Keep it',
      tone: 'danger',
    });
    if (!yes) return;
    try {
      abortRef.current?.abort();
      await removeKey();
      await reload();
    } catch (e) {
      showToast(apiErrorText(e, ai));
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSettings(false);
      setDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* -------------------------------------------------------------- layout */

  const threadsPane = (
    <Threads
      threads={threads}
      current={threadId}
      onOpen={(id) => void openThread(id)}
      onNew={newChat}
      onDelete={(t) => void removeThread(t)}
      onClose={drawer ? () => setDrawer(false) : undefined}
      status={status}
      ai={ai}
      showBack={!wide}
    />
  );

  const chatPane = (
    <main className="asst-chat">
      <header className="asst-head">
        {narrow ? (
          <Link to="/profile" className="asst-icon" aria-label="Back">
            <ArrowLeft size={18} />
          </Link>
        ) : !wide ? (
          <button type="button" className="asst-icon" aria-label="Chats" onClick={() => setDrawer(true)}>
            <Menu size={18} />
          </button>
        ) : null}
        <div className="asst-head-t">
          <h1>{title}</h1>
          <span>
            {narrow ? (
              <>
                {ai} · {conn.model} · <Usage status={status} short />
              </>
            ) : (
              <>
                Your {ai} key · <Usage status={status} />
              </>
            )}
          </span>
        </div>
        {!narrow ? (
          <label className="asst-model" title={`${ai} model`}>
            <ProviderMark id={conn.provider} size={24} />
            <span className="sr-only">{ai} model</span>
            <select value={conn.model} onChange={(e) => void changeModel(e.target.value)} disabled={modelBusy || streaming}>
              {conn.models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {narrow ? (
          <button type="button" className="asst-icon" aria-label="New chat" onClick={newChat}>
            <Plus size={18} />
          </button>
        ) : null}
        <div className="asst-gear">
          <button type="button" className="asst-icon" aria-label="Assistant settings" aria-expanded={settings} onClick={() => setSettings((v) => !v)}>
            <Settings2 size={18} />
          </button>
          <AnimatePresence>
            {settings ? (
              <SettingsMenu
                status={status}
                ai={ai}
                modelBusy={modelBusy || streaming}
                onModel={(m) => void changeModel(m)}
                onChange={() => {
                  setSettings(false);
                  setConnect('change');
                }}
                onRemove={() => void disconnect()}
                onClose={() => setSettings(false)}
              />
            ) : null}
          </AnimatePresence>
        </div>
      </header>

      <Conversation
        messages={messages}
        loading={loadingThread}
        streaming={streaming}
        ai={ai}
        currentKey={current?.key ?? null}
        printingKey={printingKey}
        onPick={(p) => void send(p)}
        onPreview={preview}
        onPrint={(key, card, html) => void printCard(key, card, html)}
        onAction={onAction}
      />

      <Composer
        inputRef={inputRef}
        streaming={streaming}
        onSend={(t) => void send(t)}
        onStop={stop}
        banner={modelChanged ? `You switched to ${conn.model}. Your next message starts a new chat.` : null}
        narrow={narrow}
      />
    </main>
  );

  const previewPane = <Preview entry={current} cards={allCards} onPick={setSelected} narrow={narrow} />;

  return (
    <div className="asst-root" data-layout={wide ? 'wide' : narrow ? 'narrow' : 'mid'}>
      {narrow ? (
        <>
          {tab === 'chats' ? threadsPane : tab === 'chat' ? chatPane : previewPane}
          <nav className="asst-tabs" aria-label="Assistant">
            {(
              [
                ['chats', 'Chats', History],
                ['chat', 'Chat', MessageSquare],
                ['preview', 'Preview', FileText],
              ] as const
            ).map(([id, label, I]) => (
              <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                <I size={19} />
                <span>{label}</span>
                {id === 'preview' && previewBadge ? <i className="asst-badge" aria-label="New bill" /> : null}
                {id === 'chat' && streaming && tab !== 'chat' ? <i className="asst-badge asst-badge-live" aria-label="Answering" /> : null}
              </button>
            ))}
          </nav>
        </>
      ) : (
        <>
          {wide ? threadsPane : null}
          {chatPane}
          {previewPane}
          <AnimatePresence>
            {!wide && drawer ? (
              <motion.div className="asst-drawer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)}>
                <motion.div className="asst-drawer-in" initial={{ x: -300 }} animate={{ x: 0 }} exit={{ x: -300 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} onClick={(e) => e.stopPropagation()}>
                  {threadsPane}
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </>
      )}

      <AnimatePresence>
        {connect ? (
          <motion.div className="asst-modal" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConnect(null)}>
            <motion.div
              className="asst-modal-in"
              role="dialog"
              aria-modal="true"
              aria-label={connect === 'reconnect' ? `Reconnect ${ai}` : 'Change your AI key'}
              initial={{ y: 16, scale: 0.98 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: 16, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}>
              <div className="asst-modal-h">
                <h2>{connect === 'reconnect' ? `Reconnect ${ai}` : 'Change your AI key'}</h2>
                <button type="button" className="asst-icon" aria-label="Close" onClick={() => setConnect(null)}>
                  <X size={18} />
                </button>
              </div>
              <p className="asst-modal-lead">
                {connect === 'reconnect'
                  ? `${ai} stopped accepting your saved key. Paste a new key, or switch to another AI.`
                  : `Connected now: ${ai} (${conn.keyPreview}). A new key replaces it. Changing the AI or model starts a new chat.`}
              </p>
              <ConnectForm
                status={status}
                submitLabel="Save key"
                onCancel={() => setConnect(null)}
                onSaved={(next) => {
                  setStatus(next);
                  setConnect(null);
                  showToast(`Connected ${providerName(next, next.connection?.provider)}`);
                }}
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {toast}
    </div>
  );
}

/* ================================================================== parts */

function Usage({ status, short }: { status: Status; short?: boolean }) {
  const { used, limit } = status.usage;
  const left = limit - used;
  return (
    <em className="asst-usage" data-low={limit > 0 && left <= Math.max(10, limit * 0.1)} title={`${Math.max(0, left)} messages left this month`}>
      {used} / {limit}
      {short ? '' : ' this month'}
    </em>
  );
}

function Threads({
  threads,
  current,
  onOpen,
  onNew,
  onDelete,
  onClose,
  status,
  ai,
  showBack,
}: {
  threads: Thread[] | null;
  current: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onDelete: (t: Thread) => void;
  onClose?: () => void;
  status: Status;
  ai: string;
  /** No studio sidebar on this screen: offer the way back. */
  showBack?: boolean;
}) {
  const { used, limit } = status.usage;
  return (
    <aside className="asst-threads" aria-label="Chats">
      <div className="asst-brand">
        <span className="asst-logo">S</span>
        <div>
          <b>Seznik Assistant</b>
          <span>
            {ai} · {status.connection?.keyPreview}
          </span>
        </div>
        {onClose ? (
          <button type="button" className="asst-icon" aria-label="Close" onClick={onClose} style={{ marginLeft: 'auto' }}>
            <X size={18} />
          </button>
        ) : null}
      </div>
      <button type="button" className="asst-new" onClick={onNew}>
        <Plus size={16} /> New chat
      </button>
      <div className="asst-side-h">
        <History size={13} /> Recent
      </div>
      {threads === null ? (
        <ul className="asst-list" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="asst-skel-row" />
          ))}
        </ul>
      ) : threads.length === 0 ? (
        <p className="asst-side-empty">No chats yet. Ask for your first bill.</p>
      ) : (
        <ul className="asst-list">
          <AnimatePresence initial={false}>
            {threads.map((t) => (
              <motion.li key={t.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <button type="button" className="asst-thread-btn" aria-current={t.id === current ? 'true' : undefined} onClick={() => onOpen(t.id)}>
                  <span>{t.title || 'New chat'}</span>
                  <time>{timeAgo(t.updatedAt)}</time>
                </button>
                <button type="button" className="asst-del" aria-label={`Delete ${t.title || 'chat'}`} title="Delete chat" onClick={() => onDelete(t)}>
                  <Trash2 size={14} />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      <div className="asst-meter">
        <div className="asst-meter-t">
          <span>Messages this month</span>
          <b>
            {used} / {limit}
          </b>
        </div>
        <div className="asst-bar">
          <i style={{ width: `${limit ? Math.min(100, (used / limit) * 100) : 0}%` }} />
        </div>
        <span className="asst-meter-f">Billed to your own {ai} account</span>
      </div>
      {showBack ? (
        <Link to="/workspace" className="asst-side-back">
          <ArrowLeft size={14} /> Back to Workspace
        </Link>
      ) : null}
    </aside>
  );
}

function SettingsMenu({
  status,
  ai,
  modelBusy,
  onModel,
  onChange,
  onRemove,
  onClose,
}: {
  status: Status;
  ai: string;
  modelBusy: boolean;
  onModel: (m: string) => void;
  onChange: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const conn = status.connection!;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.parentElement?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [onClose]);
  const since = new Date(conn.connectedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <motion.div ref={ref} className="asst-pop" role="dialog" aria-label="Assistant settings" initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
      <div className="asst-pop-ai">
        <ProviderMark id={conn.provider} size={34} />
        <div>
          <b>{ai}</b>
          <span>
            Key {conn.keyPreview} · since {since}
          </span>
        </div>
      </div>
      <label className="asst-pop-field">
        <span>Model</span>
        <select value={conn.model} onChange={(e) => onModel(e.target.value)} disabled={modelBusy}>
          {conn.models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <div className="asst-pop-usage">
        <div className="asst-meter-t">
          <span>Messages this month</span>
          <b>
            {status.usage.used} / {status.usage.limit}
          </b>
        </div>
        <div className="asst-bar">
          <i style={{ width: `${status.usage.limit ? Math.min(100, (status.usage.used / status.usage.limit) * 100) : 0}%` }} />
        </div>
      </div>
      <div className="asst-pop-actions">
        <button type="button" className="asst-btn asst-btn-sm" onClick={onChange}>
          <KeyRound size={14} /> Change key
        </button>
        <button type="button" className="asst-btn asst-btn-sm asst-btn-danger" onClick={onRemove}>
          <Unplug size={14} /> Remove key
        </button>
      </div>
      <p className="asst-pop-fine">Your key is stored encrypted. {ai} bills your own account for what the assistant uses.</p>
    </motion.div>
  );
}

function Conversation({
  messages,
  loading,
  streaming,
  ai,
  currentKey,
  printingKey,
  onPick,
  onPreview,
  onPrint,
  onAction,
}: {
  messages: UiMessage[];
  loading: boolean;
  streaming: boolean;
  ai: string;
  currentKey: string | null;
  printingKey: string | null;
  onPick: (prompt: string) => void;
  onPreview: (key: string) => void;
  onPrint: (key: string, card: Card, html: string) => void;
  onAction: (action: InlineAction, messageId: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);
  const signature = messages.map((m) => `${m.id}:${m.text.length}:${m.tools.map((t) => t.status).join('')}:${m.cards.length}:${m.error ? 1 : 0}`).join('|');

  useEffect(() => {
    const el = scroller.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [signature, loading]);

  // A new message from the user always scrolls down.
  const count = messages.length;
  useEffect(() => {
    atBottom.current = true;
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  return (
    <div
      className="asst-scroll"
      ref={scroller}
      onScroll={(e) => {
        const el = e.currentTarget;
        atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      }}
      aria-live="polite"
      aria-busy={streaming}>
      {loading ? (
        <div className="asst-convo">
          <div className="asst-skel-msg asst-skel-me" />
          <div className="asst-skel-msg" />
          <div className="asst-skel-msg asst-skel-short" />
        </div>
      ) : messages.length === 0 ? (
        <Empty ai={ai} onPick={onPick} />
      ) : (
        <div className="asst-convo">
          {messages.map((m) =>
            m.role === 'user' ? (
              <motion.div key={m.id} className="asst-msg asst-msg-me" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <p className="asst-bubble">{m.text}</p>
              </motion.div>
            ) : (
              <motion.div key={m.id} className="asst-msg" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <span className="asst-avatar" aria-hidden>
                  S
                </span>
                <div className="asst-msg-body">
                  {m.note ? (
                    <p className="asst-note">
                      <Info size={13} /> {m.note}
                    </p>
                  ) : null}
                  {m.tools.length ? (
                    <ul className="asst-tools">
                      {m.tools.map((t) => (
                        <ToolChip key={t.id} tool={t} stopped={!m.streaming} />
                      ))}
                    </ul>
                  ) : null}
                  {m.text ? <RichText text={m.text} caret={m.streaming} /> : null}
                  {m.streaming && !m.text && !m.tools.some((t) => t.status === 'running') ? (
                    <div className="asst-typing" aria-label="Thinking">
                      <i />
                      <i />
                      <i />
                    </div>
                  ) : null}
                  {m.cards.map((card, i) => {
                    const key = `${m.id}:${i}`;
                    return (
                      <BillCard
                        key={key}
                        card={card}
                        active={key === currentKey}
                        printing={printingKey === key}
                        onPreview={() => onPreview(key)}
                        onPrint={(html) => onPrint(key, card, html)}
                      />
                    );
                  })}
                  {m.stopped ? <span className="asst-stopped">Stopped</span> : null}
                  {m.error ? (
                    <div className="asst-msg-err" role="alert">
                      <p>{m.error.text}</p>
                      {m.error.action ? (
                        <button type="button" className="asst-btn asst-btn-sm" onClick={() => onAction(m.error!.action!, m.id)}>
                          {m.error.action === 'reconnect' ? (
                            <>
                              <KeyRound size={14} /> Reconnect {ai}
                            </>
                          ) : m.error.action === 'new-chat' ? (
                            <>
                              <Plus size={14} /> New chat
                            </>
                          ) : (
                            <>
                              <RotateCw size={14} /> Try again
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </motion.div>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function Empty({ ai, onPick }: { ai: string; onPick: (prompt: string) => void }) {
  return (
    <div className="asst-empty">
      <motion.div className="asst-empty-mark" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        S
      </motion.div>
      <h2>What should we bill today?</h2>
      <p>Ask in plain words. The assistant makes and edits GST bills with your {ai} account and shows each one here, ready to print.</p>
      <div className="asst-starters">
        {STARTERS.map((s, i) => (
          <motion.button key={s.label} type="button" onClick={() => onPick(s.prompt)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
            <span className="asst-starter-i">
              <s.icon size={17} />
            </span>
            <b>{s.label}</b>
            <span>{s.prompt}</span>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function Composer({
  inputRef,
  streaming,
  onSend,
  onStop,
  banner,
  narrow,
}: {
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  streaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
  banner: string | null;
  narrow: boolean;
}) {
  const [draft, setDraft] = useState('');

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [draft, inputRef]);

  const submit = () => {
    if (streaming || !draft.trim()) return;
    onSend(draft);
    setDraft('');
  };

  return (
    <div className="asst-compose">
      {banner ? (
        <p className="asst-banner">
          <Info size={14} /> {banner}
        </p>
      ) : null}
      <form
        className="asst-input"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}>
        <textarea
          ref={inputRef}
          rows={1}
          value={draft}
          maxLength={MESSAGE_MAX}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder="Ask for a bill, or a change to one…"
          aria-label="Message"
        />
        {streaming ? (
          <button type="button" className="asst-send asst-stop" onClick={onStop} aria-label="Stop answering" title="Stop">
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button type="submit" className="asst-send" aria-label="Send" disabled={!draft.trim()}>
            <ArrowUp size={18} />
          </button>
        )}
      </form>
      {!narrow || draft.length > MESSAGE_MAX - 500 ? (
        <p className="asst-hint">
          {!narrow ? <span>Enter to send · Shift+Enter for a new line</span> : null}
          {draft.length > MESSAGE_MAX - 500 ? (
            <span className="asst-count">
              {draft.length} / {MESSAGE_MAX}
            </span>
          ) : null}
        </p>
      ) : null}
    </div>
  );
}

function Preview({ entry, cards, onPick, narrow }: { entry: { key: string; card: Card } | null; cards: { key: string; card: Card }[]; onPick: (key: string) => void; narrow: boolean }) {
  const html = useCardHtml(entry?.card ?? null);
  if (!entry) {
    return (
      <aside className="asst-prev" aria-label="Preview">
        <div className="asst-noprev">
          <div className="asst-noprev-sheet" />
          <b>No bill yet</b>
          <span>Bills the assistant makes show up here as the full A4 page, ready to print.</span>
        </div>
      </aside>
    );
  }
  const { card } = entry;
  const bill = card.document.bill;
  // One bill can show up several times (made, then changed): list each bill once, latest version.
  const distinct = cards.filter((c, i) => cards.findIndex((x, j) => j > i && x.card.document.id === c.card.document.id) === -1);
  return (
    <aside className="asst-prev" aria-label="Preview">
      <div className="asst-prev-h">
        <div>
          <span className="asst-card-kind">{billTitle(bill)}</span>
          <b>{bill.number}</b>
          <span>
            {bill.customer.name || 'No customer name'} · {rupees(card.totals.total)}
          </span>
        </div>
        <Link to={billsHref(card)} className="asst-btn asst-btn-sm">
          <ExternalLink size={14} /> Open in Bills
        </Link>
      </div>
      <div className="asst-prev-stage">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={`${entry.key}`} className="asst-prev-page" initial={{ opacity: 0, y: 18, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}>
            <BillPreview html={html} maxWidth={narrow ? 560 : 420} />
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="asst-prev-print">
        <PrintBar html={html} name={cardName(card)} kind="invoice" />
      </div>
      {distinct.length > 1 ? (
        <div className="asst-strip" aria-label="Bills in this chat">
          {distinct.map((c) => (
            <button key={c.key} type="button" aria-pressed={c.card.document.id === card.document.id} onClick={() => onPick(c.key)}>
              <Receipt size={13} /> {c.card.document.bill.number}
            </button>
          ))}
        </div>
      ) : null}
    </aside>
  );
}
