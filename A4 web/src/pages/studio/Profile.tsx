import {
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
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { Rise } from '~/components/studio/SectionCard';
import { PageHead, Toggle } from '~/components/ui';
import { useJobs } from '~/lib/jobs';
import { setPrinterSettings, usePrinter, usePrinterSettings } from '~/lib/printer';
import { cloudConfigured } from '~/lib/sync/config';
import { useStoredMode } from '~/lib/sync/status';
import { setThemeMode, useScheme, type ThemeMode } from '~/lib/theme';
import { readBusiness } from '~/pages/business/shared';

function Row({ icon: Icon, title, subtitle, value, to, href }: { icon: LucideIcon; title: string; subtitle?: string; value?: ReactNode; to?: string; href?: string }) {
  const body = (
    <>
      <span className="me-row-icon">
        <Icon size={21} />
      </span>
      <span className="grow">
        <b className="small">{title}</b>
        {subtitle ? <span className="caption">{subtitle}</span> : null}
      </span>
      {value ? <span className="value">{value}</span> : null}
      {href ? <ArrowUpRight size={18} className="muted" /> : <ChevronRight size={18} className="muted" />}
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
  const stored = useStoredMode();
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
            <span className="caption">Works in this browser. Your documents stay here unless you sign in to sync.</span>
            <span className="small" style={{ color: 'var(--primary-text)', fontWeight: 700 }}>
              Here for you.
            </span>
          </div>
        </div>
      </Rise>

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
        <Toggle label="Smooth photos (dither greys into dots)" checked={settings.dither} onChange={(dither) => setPrinterSettings({ dither })} />
      </div>

      <p className="me-section-label">Your business</p>
      <Row
        icon={Building2}
        title="Business details"
        subtitle={business.name ? `${business.name}${business.gstin ? ` · ${business.gstin}` : ''}` : 'Used by GST bills, shop kit and visiting cards'}
        to="/bills/business"
      />

      <p className="me-section-label">Storage</p>
      <Row
        icon={Cloud}
        title="Storage & sync"
        subtitle={!cloudConfigured ? 'This browser only · cloud sync not set up yet' : stored.mode === 'cloud' ? 'Synced with your account' : 'This browser only · sign in to sync'}
        to="/account"
      />
      {cloudConfigured ? <Row icon={MessageSquareText} title="Seznik Assistant" subtitle="Make and print GST bills by chatting, with your own Claude, Gemini or ChatGPT key" to="/assistant" /> : null}
      {cloudConfigured ? <Row icon={Bot} title="Use with your AI" subtitle="Claude, ChatGPT, Cursor and Gemini on your Seznik account" to="/account/ai" /> : null}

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
      <Row icon={ShoppingBag} title="Buy paper & rolls" subtitle="Shop from us · delivered, order on WhatsApp" to="/store" />
      <Row icon={LifeBuoy} title="Help & support" subtitle="Questions, printer help, contact" to="/support" />
      <Row icon={Download} title="Get the phone app" subtitle="Scanning, WhatsApp sharing and more" to="/download" />
      <Row icon={Globe} title="Seznik website" to="/" />

      <details className="glass-card me-details">
        <summary className="me-row" style={{ boxShadow: 'none', border: 0, background: 'none' }}>
          <span className="me-row-icon">
            <Info size={21} />
          </span>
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
