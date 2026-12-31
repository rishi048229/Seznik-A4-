/**
 * A row of ready-made, prefilled canvas templates for a section (Kids, Study, Office, Legal, Shop),
 * each a real thumbnail of the template. A click opens its large preview in Canvas, where it can be
 * used (Plus ones offer the upgrade there).
 */
import { ChevronRight, Lock } from '~/components/icons/glyph';
import { Link } from 'react-router';

import { canUsePremium } from '@/lib/canvas/plan';
import { sectionTemplates, templatePreviewDoc, type TemplateCategory } from '@/lib/canvas/templates';
import { useAccountUser } from '~/lib/sync/status';
import { PageView } from '~/pages/canvas/PageView';

import './design-picker.css';

const ART_W = 132;
const ART_H = 168;

export function SectionTemplates({ categories, title = 'Ready-made templates', caption, limit = 16 }: { categories: readonly TemplateCategory[]; title?: string; caption?: string; limit?: number }) {
  const list = sectionTemplates(categories, limit);
  const open = canUsePremium(useAccountUser()?.plan);
  if (list.length === 0) return null;
  return (
    <section className="st" aria-label={title}>
      <div className="st-head">
        <div>
          <h2 className="subheading">{title}</h2>
          <p className="caption">{caption ?? 'Filled with sample text. Change anything in Canvas.'}</p>
        </div>
        <Link to="/canvas" className="st-all">
          See all <ChevronRight size={15} />
        </Link>
      </div>
      <div className="st-row">
        {list.map((tpl) => {
          const doc = templatePreviewDoc(tpl);
          const width = Math.round(Math.min(ART_W - 16, ((ART_H - 16) * doc.w) / doc.h));
          return (
            <Link key={tpl.id} to={`/canvas?preview=${tpl.id}`} className="st-card" title={tpl.blurb}>
              <span className="st-art">
                <PageView doc={doc} width={width} lazy />
                {tpl.premium && !open ? (
                  <span className="dp-plus">
                    <Lock size={10} /> PLUS
                  </span>
                ) : null}
              </span>
              <b>{tpl.label}</b>
              <small>{tpl.blurb}</small>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
