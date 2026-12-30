import {
  Morph,
  ArrowUpRight,
  Bot,
  MessageSquareText,
  Building2,
  ChevronRight,
  Clock,
  Cloud,
  Download,
  Globe,
  Info,
  LifeBuoy,
  Monitor,
  Moon,
  Printer,
  ShoppingBag,
  Sun,
  type LucideIcon,
} from '~/components/icons/glyph';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { isPaid, PLAN_NAMES } from '@/lib/plan';
import { PlusTag } from '~/components/PlusTag';
import { Rise } from '~/components/studio/SectionCard';
import { WhereKept } from '~/components/studio/WhereKept';
import { FreePlanNote } from '~/components/studio/FreePlanNote';
import { PageHead, Toggle } from '~/components/ui';
import { useJobs } from '~/lib/jobs';
import { FEATURES } from '~/lib/features';
import { setPrinterSettings, usePrinter, usePrinterSettings } from '~/lib/printer';
import { cloudConfigured } from '~/lib/sync/config';
import { useAccountUser } from '~/lib/sync/status';
import { setThemeMode, useScheme, type ThemeMode } from '~/lib/theme';
import { readBusiness } from '~/pages/business/shared';
import { StoryBox } from '~/components/icons/story/StoryIcon';

function Row({ icon: Icon, title, subtitle, value, to, href }: { icon: LucideIcon; title: string; subtitle?: string; value?: ReactNode; to?: string; href?: string }) {
  const body = (
    <>
      <StoryBox className="me-row-icon">
        <Icon size={21} />
      </StoryBox>
      <span className="grow">
        <b className="small">{title}</b>
        {subtitle ? <span className="caption">{subtitle}</span> : null}
      </span>
      {value ? <span className="value">{value}</span> : null}
      <Morph when={href} on={ArrowUpRight} off={ChevronRight} size={18} className="muted" />
    </>
  );
  if (href) {
    return (
      <a href={href} className="me-row" target="_blank" rel="noreferrer">
        {body}
      </a>
    );
  }
  return (
    <Link to={to ?? '/'} className="me-row">
      {body}
    </Link>
  );
}

function readThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem('a4.theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  } catch {
    return 'system';
  }
}

/** The app's Me tab: printer, business details, theme, help, and links to Jobs, Shop and Support. */
export function Profile() {
  const printer = usePrinter();
  const settings = usePrinterSettings();
  const jobs = useJobs();
  const business = readBusiness();
  const user = useAccountUser();
  const plus = isPaid(user?.plan);
  useScheme(); // re-render when the theme changes, so the switch shows the right choice
  const mode = readThemeMode();
  const connected = printer.status === 'connected' || printer.status === 'printing';

  return (
    <div className="me">
      <PageHead title="Me" caption="Your printer, settings and help." />

      <Rise>
        <div className="glass-card me-brand">
          <img src="/favicon.svg" alt="" width={52} height={52} />
          <div className="grow" style={{ display: 'grid', gap: 3 }}>
            <b>
              Seznik <span style={{ color: 'var(--primary-text)' }}>A4</span> Studio
            </b>
            {user ? <span className="small me-who">{user.name ?? user.email ?? user.phone}</span> : null}
            <span className="caption">{user && plus ? `${PLAN_NAMES[user.plan]} · in step with your other devices` : user ? 'Free plan · your work is kept in this browser' : 'Your work is kept in this browser'}</span>
          </div>
        </div>
      </Rise>
      <FreePlanNote />

      <p className="me-section-label">Where your work is kept</p>
      <WhereKept plus={plus} />

      <p className="me-section-label">Printer</p>
      <Row
        icon={Printer}
        title="Printer"
        subtitle={connected ? `${printer.device?.name ?? 'Printer'} · connected` : printer.status === 'unsupported' ? 'Direct printing needs Chrome or Edge' : 'Not connected'}
        value={connected ? printer.device?.modelLabel : undefined}
        to="/printer"
      />
      <div className="glass-card" style={{ padding: 16, display: 'grid', gap: 14 }}>
        <div className="range-row">
          <label className="small" htmlFor="density" style={{ fontWeight: 600 }}>
            Darkness <span className="caption">· {settings.density} of 15</span>
          </label>
          <input id="density" type="range" min={0} max={15} value={settings.density} onChange={(event) => setPrinterSettings({ density: Number(event.target.value) })} />
          <span className="caption">For direct printing. The app uses 2 for draft, 7 standard and 12 best.</span>
        </div>
        <Toggle label="Smooth greys (for photos)" checked={settings.dither} onChange={(dither) => setPrinterSettings({ dither })} />
      </div>

      <p className="me-section-label">Your business</p>
      <Row
        icon={Building2}
        title="Business details"
        subtitle={business.name ? `${business.name}${business.gstin ? ` · ${business.gstin}` : ''}` : 'Used by GST bills, shop kit and visiting cards'}
        to="/bills/business"
      />

      <p className="me-section-label">Account</p>
      <Row icon={Cloud} title={plus ? 'Account & sync' : 'Account & plan'} subtitle={plus ? 'Sync, devices, password, sign out' : 'Seznik Plus, devices, password, sign out'} to="/account" />
      {FEATURES.assistant && cloudConfigured ? <Row icon={MessageSquareText} title="Seznik Assistant" subtitle="Make and print GST bills by chatting, with your own Claude, Gemini or ChatGPT key" to="/assistant" /> : null}
      {user ? <Row icon={Bot} title="Connect an AI app" subtitle="Part of Plus: it can make and print documents in your account" value={plus ? undefined : <PlusTag />} to="/account/ai" /> : null}

      <p className="me-section-label">Look</p>
      <div className="glass-card" style={{ padding: 16, display: 'grid', gap: 10 }}>
        <b className="small">Theme</b>
        <div className="theme-switch" role="group" aria-label="Theme">
          {(
            [
              { value: 'system', label: 'Auto', icon: Monitor },
              { value: 'light', label: 'Light', icon: Sun },
              { value: 'dark', label: 'Dark', icon: Moon },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={mode === option.value}
              onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                setThemeMode(option.value, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
              }}>
              <option.icon size={16} /> {option.label}
            </button>
          ))}
        </div>
        <span className="caption">Auto follows your device’s light or dark setting.</span>
      </div>

      <p className="me-section-label">More</p>
      <Row icon={Clock} title="Jobs" subtitle="Everything you printed here" value={jobs.length ? String(jobs.length) : undefined} to="/jobs" />
      <Row icon={ShoppingBag} title="Buy paper & rolls" subtitle="Seznik Shop · delivered by Amazon" to="/store" />
      <Row icon={LifeBuoy} title="Help & support" subtitle="Questions, printer help, contact" to="/support" />
      <Row icon={Download} title="Get the phone app" subtitle="Scanning, WhatsApp sharing and more" to="/download" />
      <Row icon={Globe} title="Seznik website" to="/" />

      <details className="glass-card me-details" onToggle={(event) => event.currentTarget.open && event.currentTarget.scrollIntoView({ block: 'nearest', behavior: 'smooth' })}>
        <summary className="me-row" style={{ boxShadow: 'none', border: 0, background: 'none' }}>
          <StoryBox className="me-row-icon">
            <Info size={21} />
          </StoryBox>
          <span className="grow">
            <b className="small">Quick help</b>
          </span>
          <ChevronRight size={18} className="muted" />
        </summary>
        <div className="me-details-body">
          <ol>
            <li>Turn the printer on, then open Printer to connect (Chrome or Edge).</li>
            <li>Tap + to print a PDF, photo, scan, label or site plan.</li>
            <li>Check the preview: it shows exactly what will print.</li>
            <li>Tattoos for transfer paper print mirrored by themselves.</li>
          </ol>
          <p>A4 Print by Seznik. Print documents, photos, site plans, labels and temporary tattoos on A4. No ink, no cables.</p>
        </div>
      </details>
    </div>
  );
}
