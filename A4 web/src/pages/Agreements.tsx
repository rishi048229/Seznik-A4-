import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';

import { AGREEMENT_DOCS, AGREEMENT_GROUPS } from '@/lib/printables/agreements';
import { previewDoc } from '@/lib/printables/template-previews';
import { Thumb } from '~/components/DesignPicker';
import { SectionTemplates } from '~/components/SectionTemplates';
import { PageHead } from '~/components/ui';

export function Agreements() {
  return (
    <>
      <PageHead title="Agreements & letters" caption="Legal formats in plain English, ready to print and sign: affidavits, NOCs, RTI, police complaints and letters. Each has a worked example to start from." />
      {AGREEMENT_GROUPS.map((group) => (
        <section key={group.id} className="section fade-in" style={{ marginTop: 20 }}>
          <h2 className="subheading" style={{ marginBottom: 12 }}>
            {group.title}
          </h2>
          <div className="list">
            {AGREEMENT_DOCS.filter((doc) => doc.group === group.id).map((doc) => (
              <Link key={doc.id} to={`/agreements/${doc.id}`} className="glass list-row">
                <Thumb doc={previewDoc('agreement-doc', doc.id)} width={52} />
                <span style={{ flex: 1 }}>
                  <b>{doc.title}</b>
                  <br />
                  <span className="caption">{doc.hint}</span>
                </span>
                <ChevronRight size={18} />
              </Link>
            ))}
          </div>
        </section>
      ))}
      <SectionTemplates categories={['Legal']} title="More legal templates" caption="Undertakings, indemnity bonds, legal notices and more, ready to edit in Canvas" />
    </>
  );
}
