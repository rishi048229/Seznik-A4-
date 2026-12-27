/**
 * B3 home: the App Store "Today" tab for printing. Date and a large "Today" title, then editorial story
 * cards with big artwork: a featured affidavit story, the printer, print-from-anywhere, a worksheet
 * collection, your tools, Plus templates and a paper tip.
 */
import type { ReactNode } from 'react';
import { motion } from 'motion/react';

import { Icon } from '../shared/Icon';
import { A4Thumb, PrinterPhoto, type PageKind } from '../shared/parts';
import { INBOX, PRINTER, THERMAL_NOTE, TOP_TOOLS } from '../shared/data';
import type { LabPage } from '../types';
import { Card, DATE_LINE, Eyebrow, OpenPill, PlusBadge, Screen, XIcon } from './kit';

const WORKSHEETS: { id: string; title: string; sub: string; kind: PageKind }[] = [
  { id: 'w1', title: 'Fractions, Class 5', sub: 'Maths · 4 pages', kind: 'worksheet' },
  { id: 'w2', title: 'Times tables 2 to 12', sub: 'Maths · 2 pages', kind: 'labels' },
  { id: 'w3', title: 'Cursive handwriting', sub: 'English · 3 pages', kind: 'letter' },
  { id: 'w4', title: 'Map of India: states', sub: 'Geography · 1 page', kind: 'pdf' },
];

type Nav = (p: LabPage) => void;

/* ------------------------------------------------------------------ cards */

function HeroCard({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Card i={0} className="b3-hero" onClick={() => onNavigate('create')}>
      <div className="b3-hero-glow" />
      <div className="b3-hero-text">
        <Eyebrow tone="rgba(255,255,255,0.72)">Get it done</Eyebrow>
        <h3>Make a court-ready affidavit in 2 minutes</h3>
      </div>
      <div className="b3-hero-art" aria-hidden="true">
        <A4Thumb kind="affidavit" width={112} className="b3-hero-p1" />
        <A4Thumb kind="affidavit" width={112} className="b3-hero-p2" />
        <A4Thumb kind="affidavit" width={128} className="b3-hero-p3" />
        <motion.span className="b3-hero-chip" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <Icon name="check" size={16} color="#141B18" />
          Stamp paper layout
        </motion.span>
      </div>
      <div className="b3-appbar">
        <span className="b3-appicon">
          <Icon name="document" size={26} color="#141B18" />
        </span>
        <span className="b3-appbar-text">
          <b>Affidavit maker</b>
          <small>Legal · fill in, sign and print</small>
        </span>
        <OpenPill light onClick={() => onNavigate('create')} />
      </div>
    </Card>
  );
}

function PrinterCard({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Card i={1} className="b3-printer" onClick={() => onNavigate('me')}>
      <div className="b3-printer-top">
        <div>
          <Eyebrow tone="#0B7A3B">Your printer</Eyebrow>
          <h3>{PRINTER.name} is ready</h3>
        </div>
        <span className="b3-live">
          <i />
          Connected
        </span>
      </div>
      <div className="b3-printer-stage">
        <div className="b3-printer-floor" />
        <div className="b3-paper" aria-hidden="true">
          <A4Thumb kind="worksheet" width={204} />
        </div>
        <PrinterPhoto model={PRINTER.model} height={70} />
      </div>
      <div className="b3-stats">
        <div>
          <b>
            <span className="b3-batt">
              <i style={{ width: `${PRINTER.battery}%` }} />
            </span>
            {PRINTER.battery}%
          </b>
          <small>Battery</small>
        </div>
        <div>
          <b>{PRINTER.sheetsLeft}</b>
          <small>Sheets left</small>
        </div>
        <div>
          <b>A4</b>
          <small>Thermal roll</small>
        </div>
      </div>
    </Card>
  );
}

function AnywhereCard({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Card i={2} className="b3-anywhere" onClick={() => onNavigate('jobs')}>
      <Eyebrow tone="#A4492F">Print from anywhere</Eyebrow>
      <h3>Send pages from the website or your AI. They wait right here.</h3>
      <div className="b3-sources">
        <span>
          <Icon name="web" size={18} color="#141B18" />
          seznik.in
        </span>
        <span className="b3-sources-line" aria-hidden="true">
          <i />
        </span>
        <span>
          <XIcon name="sparkle" size={18} />
          Your AI
        </span>
      </div>
      <div className="b3-notifs">
        {INBOX.map((m, k) => (
          <motion.div key={m.id} className="b3-notif" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 + k * 0.12 }}>
            <span className="b3-notif-src">{m.from === 'Website' ? <Icon name="web" size={18} color="#fff" accent="#fff" /> : <XIcon name="sparkle" size={18} color="#fff" />}</span>
            <span className="b3-notif-text">
              <small>
                From {m.from} · {m.when}
              </small>
              <b>{m.title}</b>
            </span>
            <A4Thumb kind={m.kind} width={30} />
          </motion.div>
        ))}
      </div>
      <button className="b3-wide" onClick={(e) => { e.stopPropagation(); onNavigate('jobs'); }}>
        Open print inbox
        <span className="b3-wide-count">{INBOX.length}</span>
      </button>
    </Card>
  );
}

function CollectionCard() {
  return (
    <Card i={3} className="b3-list">
      <Eyebrow tone="#3D6BE0">Collection · Study</Eyebrow>
      <h3>Back to school: 6 worksheets</h3>
      <p className="b3-sub">Print-ready pages for classes 5 to 8.</p>
      <ul>
        {WORKSHEETS.map((w) => (
          <li key={w.id}>
            <span className="b3-list-thumb">
              <A4Thumb kind={w.kind} width={34} />
            </span>
            <span className="b3-list-text">
              <b>{w.title}</b>
              <small>{w.sub}</small>
            </span>
            <OpenPill />
          </li>
        ))}
      </ul>
      <button className="b3-link b3-list-more">See all 6 worksheets</button>
    </Card>
  );
}

function ToolsCard({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Card i={4} className="b3-tools">
      <div className="b3-tools-head">
        <div>
          <Eyebrow>Your tools</Eyebrow>
          <h3>Everything to make a page</h3>
        </div>
        <button className="b3-link" onClick={() => onNavigate('create')}>
          See all
        </button>
      </div>
      <div className="b3-tools-grid">
        {TOP_TOOLS.map((t, k) => (
          <button key={t.id} className="b3-tool">
            <span className="b3-tool-ico" style={{ background: t.tint }}>
              <Icon name={t.icon} size={26} color="#141B18" live={k < 4} />
            </span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}

function PlusCard({ onNavigate }: { onNavigate: Nav }) {
  return (
    <Card i={5} className="b3-plus" onClick={() => onNavigate('me')}>
      <div className="b3-plus-glow" />
      <Eyebrow tone="#FFB7A4">Seznik Plus</Eyebrow>
      <h3>Premium templates for court, school and office</h3>
      <div className="b3-plus-fan" aria-hidden="true">
        <div className="b3-fan b3-fan-1">
          <A4Thumb kind="notice" width={96} />
          <PlusBadge />
        </div>
        <div className="b3-fan b3-fan-3">
          <A4Thumb kind="certificate" width={96} />
          <PlusBadge />
        </div>
        <div className="b3-fan b3-fan-2">
          <A4Thumb kind="resume" width={108} />
          <PlusBadge />
        </div>
      </div>
      <div className="b3-plus-foot">
        <span>
          <b>Notices, certificates, CVs</b>
          <small>and 120+ more · 200 MB cloud sync</small>
        </span>
        <OpenPill label="Try Plus" onClick={() => onNavigate('me')} />
      </div>
    </Card>
  );
}

function TipCard() {
  return (
    <Card i={6} className="b3-tip">
      <span className="b3-tip-ico">
        <XIcon name="info" size={22} color="#A4492F" />
      </span>
      <div>
        <Eyebrow tone="#A4492F">Paper tip</Eyebrow>
        <h4>Keeping a record for years?</h4>
        <p>{THERMAL_NOTE}</p>
        <button className="b3-link">About long-life paper</button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ screen */

export function HomeBody({ onNavigate }: { onNavigate: Nav }) {
  return (
    <div className="b3-feed">
      <HeroCard onNavigate={onNavigate} />
      <PrinterCard onNavigate={onNavigate} />
      <AnywhereCard onNavigate={onNavigate} />
      <CollectionCard />
      <ToolsCard onNavigate={onNavigate} />
      <PlusCard onNavigate={onNavigate} />
      <TipCard />
      <p className="b3-end">You’re all caught up</p>
    </div>
  );
}

export function Home({ page, onNavigate, overlay }: { page: LabPage; onNavigate: Nav; overlay?: ReactNode }) {
  return (
    <Screen page={page} onNavigate={onNavigate} eyebrow={DATE_LINE} title="Today" overlay={overlay}>
      <HomeBody onNavigate={onNavigate} />
    </Screen>
  );
}
