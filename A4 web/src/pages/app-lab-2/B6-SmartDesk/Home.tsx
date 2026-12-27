/**
 * B6 home: a Microsoft 365 / Google app style desk. Greeting with a one-line status summary, a search and ask
 * field that sticks under the status bar, "Needs you" smart cards, tools, profession templates, recent pages,
 * your AI connection, the cloud meter and the paper note.
 */
import type { ReactNode } from 'react';
import { motion } from 'motion/react';

import { Icon, type GlyphName } from '../shared/Icon';
import { A4Thumb, type PageKind } from '../shared/parts';
import { CLOUD, INBOX, PRINTER, RECENTS, TOP_TOOLS, USER } from '../shared/data';
import type { LabPage } from '../types';
import { Avatar, CloudMeter, PaperNote, PlusTag, Rise, SectionHead, Shell, XIcon, type XName } from './kit';

type Nav = (p: LabPage) => void;

const ADVOCATE: { id: string; title: string; kind: PageKind; premium?: boolean; uses: string }[] = [
  { id: 'a1', title: 'General affidavit', kind: 'affidavit', uses: '2.1k uses' },
  { id: 'a2', title: 'Legal notice', kind: 'notice', premium: true, uses: '940 uses' },
  { id: 'a3', title: 'Vakalatnama', kind: 'letter', uses: '1.3k uses' },
  { id: 'a4', title: 'Rent agreement', kind: 'pdf', premium: true, uses: '1.8k uses' },
  { id: 'a5', title: 'Case index', kind: 'labels', uses: '610 uses' },
];

interface Need {
  id: string;
  kicker: string;
  title: string;
  sub: string;
  icon: ReactNode;
  tint: string;
  action: string;
  actionIcon: XName;
  primary?: boolean;
  thumb?: PageKind;
  go?: LabPage;
}

const NEEDS: Need[] = [
  { id: 'n1', kicker: `Print inbox · ${INBOX[0].when}`, title: `${INBOX.length} pages from Website`, sub: INBOX[0].title, icon: <Icon name="web" size={20} color="#141B18" />, tint: '#D9F1E3', action: 'Print', actionIcon: 'arrow', primary: true, thumb: 'affidavit', go: 'jobs' },
  { id: 'n2', kicker: 'Printer · now', title: `Paper running low: ${PRINTER.sheetsLeft} sheets`, sub: 'Thermal A4 roll, about 2 days left', icon: <Icon name="printer" size={20} color="#141B18" />, tint: '#FFE2D9', action: 'Order', actionIcon: 'cart' },
  { id: 'n3', kicker: `From Claude · ${INBOX[1].when}`, title: 'Worksheet ready from Claude', sub: INBOX[1].title, icon: <XIcon name="sparkle" size={20} color="#141B18" />, tint: '#EDE4FF', action: 'Review', actionIcon: 'eye', thumb: 'worksheet', go: 'jobs' },
];

const TOOLS: { id: string; label: string; icon: GlyphName; tint: string; go?: LabPage }[] = [...TOP_TOOLS.map((t) => ({ id: t.id, label: t.label, icon: t.icon, tint: t.tint })), { id: 'tattoo', label: 'Tattoos', icon: 'tattoo' as GlyphName, tint: '#FFE7EC', go: 'tattoos' as LabPage }];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
const HELLO = greeting();

/* ------------------------------------------------------------------ header */

const DAY = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');

function Hello({ onNavigate }: { onNavigate: Nav }) {
  return (
    <header className="b6-hello">
      <div className="b6-hello-row">
        <Avatar size={44} ring onClick={() => onNavigate('me')} />
        <motion.div className="b6-hello-text" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
          <small>{DAY}</small>
          <h1>
            {HELLO}, {USER.first}
          </h1>
        </motion.div>
        <button className="b6-iconbtn" aria-label="Notifications">
          <XIcon name="bell" size={22} color="#141B18" />
          <i className="b6-badge" />
        </button>
      </div>
      <motion.p className="b6-summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.4 }}>
        <button className="b6-ctx strong" onClick={() => onNavigate('jobs')}>
          <Icon name="jobs" size={16} color="#0B7A3B" live />
          {INBOX.length} pages waiting
        </button>
        <span className="b6-sep" />
        <span className="b6-ctx">
          <i className="b6-dot live" />
          printer {PRINTER.battery}%
        </span>
        <span className="b6-sep" />
        <span className="b6-ctx">
          <XIcon name="cloud" size={16} color="#666D69" />
          {CLOUD.synced ? 'cloud synced' : 'syncing'}
        </span>
      </motion.p>
    </header>
  );
}

function SearchBar({ onNavigate }: { onNavigate: Nav }) {
  return (
    <div className="b6-sticky">
      <div className="b6-searchrow">
        <span className="b6-mini">
          <Avatar size={34} onClick={() => onNavigate('me')} />
        </span>
        <motion.button className="b6-search" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.4 }} onClick={() => onNavigate('create')}>
          <Icon name="search" size={20} color="#666D69" />
          <span>Search or ask your AI…</span>
          <span className="b6-ask">
            <XIcon name="sparkle" size={16} color="#0B7A3B" />
            Ask
          </span>
        </motion.button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ sections */

function NeedsYou({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Rise i={1}>
      <SectionHead title="Needs you" count={NEEDS.length} action="See all" onAction={() => onNavigate('jobs')} />
      <div className="b6-needs">
        {NEEDS.map((n, k) => (
          <motion.article
            key={n.id}
            className={`b6-need${n.primary ? ' primary' : ''}`}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + k * 0.08, type: 'spring', stiffness: 260, damping: 26 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => n.go && onNavigate(n.go)}>
            <div className="b6-need-top">
              <span className="b6-tile" style={{ background: n.tint }}>
                {n.icon}
              </span>
              <small>{n.kicker}</small>
              <button className="b6-x" aria-label="Dismiss" onClick={(e) => e.stopPropagation()}>
                <XIcon name="x" size={16} color="#959C98" />
              </button>
            </div>
            <div className="b6-need-body">
              <b>{n.title}</b>
              <p>{n.sub}</p>
            </div>
            {n.thumb && <A4Thumb kind={n.thumb} width={52} className="b6-need-thumb" />}
            <button
              className={`b6-btn sm${n.primary ? '' : ' ghost'}`}
              onClick={(e) => {
                e.stopPropagation();
                if (n.go) onNavigate(n.go);
              }}>
              {n.action}
              <XIcon name={n.actionIcon} size={16} color={n.primary ? '#fff' : '#141B18'} />
            </button>
          </motion.article>
        ))}
      </div>
    </Rise>
  );
}

function Tools({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Rise i={2}>
      <SectionHead title="Your tools" action="Edit" />
      <div className="b6-card b6-tools">
        {TOOLS.map((t, k) => (
          <button key={t.id} className="b6-tool" onClick={() => t.go && onNavigate(t.go)}>
            <span className="b6-tool-ico" style={{ background: t.tint }}>
              <Icon name={t.icon} size={26} color="#141B18" live={k < 3} />
            </span>
            <span className="b6-tool-label">{t.label}</span>
          </button>
        ))}
      </div>
    </Rise>
  );
}

function ForYou() {
  return (
    <Rise i={3}>
      <SectionHead title="For advocates" sub="Templates picked for your work" action="Change">
        <span className="b6-role">
          <XIcon name="star" size={12} color="#0B7A3B" strokeWidth={2.2} />
          {USER.role}
        </span>
      </SectionHead>
      <div className="b6-tpls">
        {ADVOCATE.map((t) => (
          <button key={t.id} className="b6-tpl">
            <span className="b6-tpl-sheet">
              <A4Thumb kind={t.kind} width={78} />
              {t.premium && <PlusTag />}
            </span>
            <b>{t.title}</b>
            <small>{t.uses}</small>
          </button>
        ))}
      </div>
    </Rise>
  );
}

function Recent({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Rise i={4}>
      <SectionHead title="Recent" action="See all" onAction={() => onNavigate('jobs')} />
      <div className="b6-card b6-list">
        {RECENTS.map((r) => (
          <button key={r.id} className="b6-row">
            <span className="b6-row-thumb">
              <A4Thumb kind={r.kind} width={28} />
            </span>
            <span className="b6-row-text">
              <b>{r.title}</b>
              <small>{r.meta}</small>
            </span>
            <span className="b6-chip">{r.tool}</span>
            <XIcon name="more" size={20} color="#959C98" />
          </button>
        ))}
      </div>
    </Rise>
  );
}

const AIS = [
  { name: 'Claude', on: true },
  { name: 'ChatGPT', on: false },
  { name: 'Gemini', on: false },
];

function ConnectAI({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Rise i={5}>
      <div className="b6-ai">
        <div className="b6-ai-glow" />
        <div className="b6-ai-head">
          <span className="b6-ai-ico">
            <XIcon name="link" size={22} color="#fff" />
          </span>
          <div>
            <h3>Connect your AI</h3>
            <p>Ask for a page in your AI chat. It lands in your print inbox, ready to print.</p>
          </div>
        </div>
        <div className="b6-ai-demo" aria-hidden="true">
          <span className="b6-bubble">“Make a rent agreement for 11 months”</span>
          <motion.span className="b6-bubble out" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.4 }}>
            <Icon name="check" size={16} color="#fff" accent="#7CF0AE" soft="rgba(255,255,255,0.15)" />
            Sent to your {PRINTER.name}
          </motion.span>
        </div>
        <div className="b6-ai-list">
          {AIS.map((a) => (
            <button key={a.name} className={`b6-ai-chip${a.on ? ' on' : ''}`} onClick={() => onNavigate('me')}>
              {a.on && <i className="b6-dot live" />}
              {a.name}
              <span>{a.on ? 'Connected' : 'Connect'}</span>
            </button>
          ))}
        </div>
      </div>
    </Rise>
  );
}

/* ------------------------------------------------------------------ screen */

export function Home({ page, onNavigate, overlay }: { page: LabPage; onNavigate: Nav; overlay?: ReactNode }) {
  return (
    <Shell page={page} onNavigate={onNavigate} stickAt={64} overlay={overlay}>
      <Hello onNavigate={onNavigate} />
      <SearchBar onNavigate={onNavigate} />
      <NeedsYou onNavigate={onNavigate} />
      <Tools onNavigate={onNavigate} />
      <ForYou />
      <Recent onNavigate={onNavigate} />
      <ConnectAI onNavigate={onNavigate} />
      <Rise i={6} className="b6-pad b6-tail">
        <CloudMeter onAction={() => onNavigate('me')} />
        <PaperNote />
      </Rise>
    </Shell>
  );
}
