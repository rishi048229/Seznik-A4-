import { useMemo, useState } from 'react';
import { ChevronRight, Clock, Search, X } from 'lucide-react';
import { Link } from 'react-router';

import { KIDS_SECTIONS, KIDS_TOOLS, STUDY_SECTIONS, STUDY_TOOLS, searchTools, type SectionDef, type ToolDef, type ToolGroup } from '@/lib/tools/registry';
import type { TemplateCategory } from '@/lib/canvas/templates';
import { SectionTemplates } from '~/components/SectionTemplates';
import { Rise } from '~/components/studio/SectionCard';
import { PageHead } from '~/components/ui';
import { useRecentTools } from '~/lib/toolStore';
import { toolIcon } from '~/pages/tools/icons';

import '~/pages/kids/kids.css';
import './tools.css';

const TONES = ['mint', 'peach', 'lilac', 'sun', 'sky'] as const;

type HubProps = { group: ToolGroup; title: string; eyebrow: string; caption: string; sections: SectionDef[]; tools: ToolDef[]; templates?: readonly TemplateCategory[] };

export function KidsHub() {
  return (
    <ToolHub
      group="kids"
      title="Kids corner"
      eyebrow="For little ones"
      caption="Tracing, mazes, puzzles, party kits and charts for home and school."
      sections={KIDS_SECTIONS}
      templates={['Kids']}
      tools={KIDS_TOOLS}
    />
  );
}

export function StudyHub() {
  return (
    <ToolHub
      group="study"
      title="Study"
      eyebrow="School and exams"
      caption="Worksheets, exam papers, notes, planners and reference sheets, true to size on A4."
      sections={STUDY_SECTIONS}
      templates={['Study']}
      tools={STUDY_TOOLS}
    />
  );
}

const hrefOf = (tool: ToolDef) => tool.href ?? `/${tool.group}/${tool.id}`;

/** A hub: search, section chips, recently used, and every tool as a card under its section. */
function ToolHub({ group, title, eyebrow, caption, sections, tools, templates }: HubProps) {
  const [query, setQuery] = useState('');
  const [section, setSection] = useState('all');
  const recent = useRecentTools(group);

  const found = useMemo(() => searchTools(tools, query), [tools, query]);
  const recentTools = useMemo(() => recent.map((id) => tools.find((tool) => tool.id === id)).filter((tool): tool is ToolDef => Boolean(tool && !tool.href)), [recent, tools]);
  const searching = query.trim().length > 0;
  const toolCount = tools.filter((tool) => !tool.href).length;
  const shown = sections.filter((s) => (section === 'all' || s.id === section) && found.some((tool) => tool.section === s.id));

  return (
    <>
      <PageHead title={title} caption={caption} back="/studio" eyebrow={eyebrow} />
      <div className="tool-hub">
        <label className="tool-search">
          <Search size={18} aria-hidden />
          <input
            className="tool-search-input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${toolCount} tools`}
            aria-label="Search tools"
            autoComplete="off"
            spellCheck={false}
          />
          {searching ? (
            <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => setQuery('')}>
              <X size={16} />
            </button>
          ) : null}
        </label>

        {!searching ? (
          <div className="chip-row tool-chips" role="tablist" aria-label="Sections">
            <button type="button" role="tab" className="chip" aria-pressed={section === 'all'} onClick={() => setSection('all')}>
              All
            </button>
            {sections.map((s) => {
              const Icon = toolIcon(s.icon);
              return (
                <button key={s.id} type="button" role="tab" className="chip tool-chip" aria-pressed={section === s.id} onClick={() => setSection(s.id)}>
                  <Icon size={15} /> {s.title}
                </button>
              );
            })}
          </div>
        ) : null}

        {!searching && section === 'all' && templates ? <SectionTemplates categories={templates} /> : null}

        {!searching && section === 'all' && recentTools.length > 0 ? (
          <Rise>
            <section aria-label="Recently used">
              <h2 className="tool-section-title">
                <Clock size={16} /> Recently used
              </h2>
              <div className="tool-recent">
                {recentTools.map((tool) => {
                  const Icon = toolIcon(tool.icon);
                  return (
                    <Link key={tool.id} to={hrefOf(tool)} className="chip tool-chip">
                      <Icon size={15} /> {tool.title}
                    </Link>
                  );
                })}
              </div>
            </section>
          </Rise>
        ) : null}

        {searching && found.length > 0 ? <p className="caption">{found.length} {found.length === 1 ? 'tool' : 'tools'} found</p> : null}

        {searching ? (
          found.length > 0 ? (
            <div className="tool-grid">
              {found.map((tool, index) => (
                <ToolCard key={tool.id} tool={tool} tone={TONES[index % TONES.length]} />
              ))}
            </div>
          ) : (
            <div className="card empty">
              <Search size={30} />
              <p>Nothing matches “{query.trim()}”. Try a shorter word, like “maths” or “maze”.</p>
            </div>
          )
        ) : (
          shown.map((s, sectionIndex) => {
            const Icon = toolIcon(s.icon);
            const tone = TONES[sections.indexOf(s) % TONES.length];
            return (
              <Rise key={s.id} delay={Math.min(sectionIndex, 4) * 0.04}>
                <section aria-label={s.title} className="tool-section">
                  <h2 className="tool-section-title">
                    <span className={`tile-icon tone-${tone} tool-section-icon`}>
                      <Icon size={17} />
                    </span>
                    {s.title}
                    <span className="caption">{s.hint}</span>
                  </h2>
                  <div className="tool-grid">
                    {found
                      .filter((tool) => tool.section === s.id)
                      .map((tool) => (
                        <ToolCard key={tool.id} tool={tool} tone={tone} />
                      ))}
                  </div>
                </section>
              </Rise>
            );
          })
        )}
      </div>
    </>
  );
}

function ToolCard({ tool, tone }: { tool: ToolDef; tone: string }) {
  const Icon = toolIcon(tool.icon);
  return (
    <Link to={hrefOf(tool)} className="glass tool-card">
      <span className={`tile-icon tone-${tone}`}>
        <Icon size={22} />
      </span>
      <span className="grow">
        <b className="small">{tool.title}</b>
        <span className="caption">{tool.hint}</span>
      </span>
      <ChevronRight size={16} className="muted" />
    </Link>
  );
}
