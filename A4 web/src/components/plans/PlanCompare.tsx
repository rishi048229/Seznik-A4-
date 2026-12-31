import { useRef } from 'react';

import { PLAN_GROUPS, type PlanCell } from '@/lib/plus-tour';
import { CheckCircle2 } from '~/components/icons/glyph';
import { useScene } from '~/pages/site/home/scene';
import './plans.css';

function Cell({ value }: { value: PlanCell }) {
  if (typeof value === 'string') return <td className={value === 'Coming soon' ? 'is-soon' : undefined}>{value}</td>;
  return <td>{value ? <CheckCircle2 size={20} aria-label="Yes" /> : <span aria-label="No">–</span>}</td>;
}

/** What each plan has: the free core first, then what needs Professional. */
export function PlanCompare() {
  const ref = useRef<HTMLDivElement>(null);
  useScene(ref, ({ gsap }, el) => {
    el.querySelectorAll('tbody').forEach((part) => {
      gsap.from(part.querySelectorAll('tr'), { opacity: 0, y: 16, duration: 0.45, ease: 'power2.out', stagger: 0.05, clearProps: 'transform,opacity', scrollTrigger: { trigger: part, start: 'top 90%', once: true } });
    });
  });
  return (
    <div ref={ref} className="pc-compare">
      <table>
        <caption>Compare the plans</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">Starter</th>
            <th scope="col">Professional</th>
          </tr>
        </thead>
        {PLAN_GROUPS.map((group) => (
          <tbody key={group.title}>
            <tr className="pc-group">
              <th scope="colgroup">
                {group.title}
                <small>{group.text}</small>
              </th>
              <td />
              <td />
            </tr>
            {group.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <Cell value={row.free} />
                <Cell value={row.plus} />
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}
