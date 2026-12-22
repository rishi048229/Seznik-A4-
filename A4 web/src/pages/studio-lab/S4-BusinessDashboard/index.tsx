import { CalendarDays, Download, FileSpreadsheet } from 'lucide-react';
import { useState } from 'react';

import type { StudioVariantMeta, StudioVariantProps } from '../types';
import { BillsScreen } from './Bills';
import { CreateScreen } from './Create';
import { HomeScreen } from './Home';
import { MeScreen } from './Me';
import { Shell } from './parts';
import './s4.css';

export const meta: StudioVariantMeta = {
  id: 's4',
  name: 'Business Dashboard',
  idea: 'Shop-owner first: today’s and this month’s sales, GST payable, money to collect, recent bills and the printer’s paper and battery, with New bill always one tap away.',
};

function Period() {
  const [p, setP] = useState('month');
  return (
    <div className="s4-seg" role="group" aria-label="Period">
      {(
        [
          ['today', 'Today'],
          ['month', 'This month'],
          ['fy', 'FY 26-27'],
        ] as const
      ).map(([k, l]) => (
        <button key={k} type="button" aria-pressed={p === k} className={p === k ? 'is-on' : ''} onClick={() => setP(k)}>
          {k === 'month' ? <CalendarDays size={14} /> : null}
          {l}
        </button>
      ))}
    </div>
  );
}

export default function Variant({ page, onNavigate }: StudioVariantProps) {
  if (page === 'create') {
    return (
      <Shell page={page} onNavigate={onNavigate} title="Create" sub="Everything your A4 prints, with the tools you use most first.">
        <CreateScreen onNavigate={onNavigate} />
      </Shell>
    );
  }
  if (page === 'bills') {
    return (
      <Shell
        page={page}
        onNavigate={onNavigate}
        title="Bills"
        sub="Tax invoices, bills of supply and estimates · FY 2026-27"
        actions={
          <button type="button" className="s4-btn">
            <FileSpreadsheet size={15} /> GSTR-1 export
          </button>
        }>
        <BillsScreen />
      </Shell>
    );
  }
  if (page === 'me') {
    return (
      <Shell page={page} onNavigate={onNavigate} title="Settings" sub="Your account, business details, plan and printer.">
        <MeScreen />
      </Shell>
    );
  }
  return (
    <Shell
      page={page}
      onNavigate={onNavigate}
      title="Good afternoon, Rohit"
      sub="Tuesday, 22 December 2026 · Sharma Traders, Pune"
      actions={
        <>
          <Period />
          <button type="button" className="s4-btn">
            <Download size={15} /> Export
          </button>
        </>
      }>
      <HomeScreen onNavigate={onNavigate} />
    </Shell>
  );
}
