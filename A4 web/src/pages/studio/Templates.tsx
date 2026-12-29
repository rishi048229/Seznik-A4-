import { LayoutGrid } from '~/components/icons/glyph';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';

import { TEMPLATE_GROUPS, TEMPLATES, templateHtml, type TemplateId } from '@/lib/printables/templates';
import { PickTabs } from '~/components/ToolPicker';
import { EditorPage, Group, PageHead } from '~/components/ui';

/** The real page, drawn small: the template's own HTML in a scaled, non-interactive frame (with a paper margin, as printed). */
function PageThumb({ html, title }: { html: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(150);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="template-paper" ref={box}>
      <iframe title={title} srcDoc={html} loading="lazy" tabIndex={-1} aria-hidden sandbox="" style={{ transform: `translate(${width * 0.06}px, ${width * 0.06}px) scale(${(width * 0.88) / 794})` }} />
    </div>
  );
}

/** The app's Templates screen: ready blank pages to fill in by hand, by group. */
export function Templates() {
  const pages = useMemo(() => Object.fromEntries(TEMPLATES.map((item) => [item.id, templateHtml(item.id)])) as Record<TemplateId, string>, []);
  const [group, setGroup] = useState<string>(TEMPLATE_GROUPS[0]);
  return (
    <>
      <PageHead
        eyebrow="Blank pages"
        title="Templates"
        caption={`${TEMPLATES.length} ready pages to fill in by hand: planners, registers, bills and study sheets.`}
      />
      <div className="studio-home">
        <PickTabs tabs={TEMPLATE_GROUPS.map((g) => ({ id: g, title: g }))} value={group} onChange={setGroup} />
        <div key={group} className="template-group pick-body">
            <div className="template-grid">
              {TEMPLATES.filter((item) => item.group === group).map((item) => (
                <Link key={item.id} to={`/templates/${item.id}`} className="template-cell" aria-label={`${item.name}. ${item.blurb}`}>
                  <PageThumb html={pages[item.id]} title={item.name} />
                  <b>{item.name}</b>
                  <span className="caption">{item.blurb}</span>
                </Link>
              ))}
            </div>
        </div>
      </div>
    </>
  );
}

/** One template, ready to print (the app opens it straight in its print preview). */
export function TemplatePage() {
  const { id } = useParams();
  const info = TEMPLATES.find((item) => item.id === id);
  if (!info) {
    return (
      <>
        <PageHead title="Template" back="/templates" />
        <div className="card empty">
          <LayoutGrid size={32} />
          <p>That template is not here. Pick one from the list.</p>
          <Link to="/templates" className="btn btn-primary">
            All templates
          </Link>
        </div>
      </>
    );
  }
  const others = TEMPLATES.filter((item) => item.group === info.group && item.id !== info.id);
  return (
    <EditorPage eyebrow={info.group} title={info.name} caption={info.blurb} back="/templates" html={templateHtml(info.id)} fileName={info.name} kind="template">
      <Group title="Fill it in by hand">
        <p className="small muted">A blank page, ready to print as many copies as you need. Print, then write on it with a pen.</p>
      </Group>
      {others.length ? (
        <Group title={`More ${info.group.toLowerCase()}`}>
          <div className="chip-row" style={{ flexWrap: 'wrap' }}>
            {others.map((item) => (
              <Link key={item.id} to={`/templates/${item.id}`} className="chip-btn">
                {item.name}
              </Link>
            ))}
          </div>
        </Group>
      ) : null}
    </EditorPage>
  );
}
