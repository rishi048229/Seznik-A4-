import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { TEMPLATES } from '@/lib/canvas/templates';
import { kindOfFile } from '@/lib/cloud-files';
import { filesByFolder, foldersOf } from '@/lib/cloud-folders';
import { CONVERT_SOURCES } from '@/lib/convert/tools';
import { dailySheet, printsText, weekOf } from '@/lib/home-board';
import { FileIcon } from '~/components/FileIcon';
import { ArrowRight } from '~/components/icons/glyph';
import { liveIconFor } from '~/components/icons/live';
import { StoryBox } from '~/components/icons/story/StoryIcon';
import { EASE } from '~/components/motion';
import { Rise, SectionTitle } from '~/components/studio/SectionCard';
import { useCanvasIndex } from '~/lib/canvas-store';
import { useCloudFiles, useFolderRecords } from '~/lib/cloud-files';
import { timeAgo, useJobs } from '~/lib/jobs';
import { useFreePlan } from '~/lib/sync/status';
import '~/pages/canvas/canvas.css';
import { Sketch } from '~/pages/canvas/Sketch';
import { TemplateCard } from '~/pages/canvas/TemplateBrowser';
import { CloudFolder } from '~/pages/files/CloudFolder';
import './home-board.css';

/** The last seven days of printing in this browser, one bar a day. */
export function WeekPanel() {
  const jobs = useJobs();
  const reduce = useReducedMotion();
  const [picked, setPicked] = useState<string | null>(null);
  const days = useMemo(() => weekOf(jobs.map((job) => job.at)), [jobs]);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const top = Math.max(1, ...days.map((day) => day.count));
  const day = days.find((d) => d.key === picked);
  return (
    <Rise className="sh-panel hb-week" delay={0.14}>
      <h2>Your week</h2>
      <p className="hb-total" aria-live="polite">
        <b>{day ? day.count : total}</b> {day ? (day.today ? 'today' : `on ${day.name}`) : 'different things printed'}
      </p>
      <div className="hb-bars" onMouseLeave={() => setPicked(null)}>
        {days.map((d, i) => (
          <button
            key={d.key}
            type="button"
            className={d.today ? 'is-today' : undefined}
            aria-label={`${d.name}: ${printsText(d.count)}`}
            onMouseEnter={() => setPicked(d.key)}
            onFocus={() => setPicked(d.key)}
            onBlur={() => setPicked(null)}>
            <span>
              <motion.i
                className={d.count ? undefined : 'is-none'}
                style={{ height: d.count ? `${(d.count / top) * 100}%` : 4 }}
                initial={reduce ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.6, ease: EASE, delay: 0.15 + i * 0.05 }}
              />
            </span>
            {d.letter}
          </button>
        ))}
      </div>
    </Rise>
  );
}

/** Designs saved on the canvas, to carry on with. */
export function DesignsRow() {
  const designs = useCanvasIndex();
  if (!designs?.length) return null;
  return (
    <section aria-label="Carry on designing">
      <SectionTitle title="Carry on designing" action="All designs" to="/canvas" />
      <div className="hb-designs">
        {designs.slice(0, 6).map((d, i) => (
          <Rise key={d.id} delay={i * 0.04}>
            <Link to={`/canvas/${d.id}`} className="hb-design">
              <span className="hb-design-art">
                <span style={{ width: `${Math.min(1, d.w / d.h) * 100}%` }}>
                  <Sketch boxes={d.sketch} bg={d.bg} w={d.w} h={d.h} />
                </span>
              </span>
              <b>{d.name}</b>
              <small>{timeAgo(d.updatedAt)}</small>
            </Link>
          </Rise>
        ))}
      </div>
    </section>
  );
}

/** "What do you have?": straight into the converters with that kind of file chosen. */
export function ConvertStrip() {
  return (
    <Rise>
      <section className="sh-panel hb-convert" aria-label="Convert a file">
        <div>
          <h3>Convert a file</h3>
          <p className="sh-muted">Pick what you have and see what it can become.</p>
        </div>
        <div className="hb-kinds">
          {CONVERT_SOURCES.map((s) => (
            <Link key={s.id} to={`/pdf?from=${s.id}`}>
              <FileIcon name={s.sample} size={40} />
              {s.label}
            </Link>
          ))}
        </div>
      </section>
    </Rise>
  );
}

/** One small sheet to print, a different one each day. */
export function DailyCard() {
  const [sheet] = useState(() => dailySheet());
  const Icon = liveIconFor({ to: sheet.href, label: sheet.title });
  return (
    <Rise delay={0.05} className="hb-daily-slot">
      <Link to={sheet.href} className="hb-daily">
        <StoryBox className="hb-daily-ico" onGreen>
          <Icon size={64} />
        </StoryBox>
        <span>
          <small>Today’s sheet</small>
          <b>{sheet.title}</b>
          <span>{sheet.hint}</span>
        </span>
        <ArrowRight size={20} />
      </Link>
    </Rise>
  );
}

/** One template of each kind, drawn from the template itself. */
export function TemplatesRow() {
  const navigate = useNavigate();
  const free = useFreePlan();
  const picks = useMemo(() => {
    const seen = new Set<string>();
    return TEMPLATES.filter((tpl) => !tpl.premium && !seen.has(tpl.category) && seen.add(tpl.category)).slice(0, 8);
  }, []);
  const open = (id: string) => navigate(`/canvas?preview=${id}`);
  return (
    <section aria-label="Ready-made pages">
      <SectionTitle title="Ready-made pages" action={`All ${TEMPLATES.length}`} to="/templates" />
      <div className="h-scroll hb-templates">
        {picks.map((tpl) => (
          <TemplateCard key={tpl.id} tpl={tpl} locked={!!tpl.premium && free} onPreview={() => open(tpl.id)} onUse={() => open(tpl.id)} />
        ))}
      </div>
    </section>
  );
}

/** Cloud files as their coloured folders. */
export function FoldersRow() {
  const files = useCloudFiles();
  const folders = foldersOf(useFolderRecords());
  const free = useFreePlan();
  if (free && !files.length) return null;
  const inside = filesByFolder(files, folders, kindOfFile);
  const shown = [...folders].sort((a, b) => (inside[b.id][0]?.addedAt ?? 0) - (inside[a.id][0]?.addedAt ?? 0)).slice(0, 6);
  return (
    <section aria-label="Your folders">
      <SectionTitle title="Your folders" action="Cloud files" to="/files" />
      <div className="hb-folders">
        {shown.map((f, i) => (
          <Rise key={f.id} delay={i * 0.04}>
            <Link to={`/files?folder=${encodeURIComponent(f.id)}`} className="fd-host" aria-label={`${f.label}, ${inside[f.id].length} files`}>
              <CloudFolder folder={f} files={inside[f.id]} count={inside[f.id].length} />
            </Link>
          </Rise>
        ))}
      </div>
    </section>
  );
}
