import { Copy, ExternalLink, Locate, Mail, Phone, Search } from '~/components/icons/glyph';

import { ENTITY_LABELS, formatRupees, type EntityKind, type OcrEntity } from '@/lib/ocr';

const ORDER: EntityKind[] = ['phone', 'email', 'url', 'amount', 'date', 'gstin', 'pan', 'ifsc', 'pin'];

function shown(entity: OcrEntity) {
  if (entity.kind === 'amount') return formatRupees(entity.value);
  if (entity.kind === 'date') {
    const date = new Date(`${entity.value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? entity.text : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  if (entity.kind === 'gstin' || entity.kind === 'ifsc') return entity.value;
  return entity.text;
}

/** Phone numbers, emails, links, dates, amounts and codes found in the text, each with an action. */
export function FoundList({ entities, onCopy, onShow }: { entities: OcrEntity[]; onCopy: (text: string, what: string) => void; onShow: (blockId: string) => void }) {
  if (entities.length === 0) {
    return (
      <div className="ocr-empty">
        <Search size={30} />
        <p>Nothing special found yet. Phone numbers, emails, links, dates, ₹ amounts, GSTIN, PAN, IFSC and PIN codes show up here.</p>
      </div>
    );
  }
  return (
    <div className="ocr-found">
      <p className="caption">Found by pattern, so check them before you rely on one.</p>
      {ORDER.filter((kind) => entities.some((entity) => entity.kind === kind)).map((kind) => (
        <div key={kind} className="ocr-found-group">
          <h4>{ENTITY_LABELS[kind]}</h4>
          {entities
            .filter((entity) => entity.kind === kind)
            .map((entity) => (
              <div key={`${entity.kind}-${entity.value}`} className="ocr-entity">
                <span className="value">
                  {shown(entity)}
                  {entity.kind === 'gstin' ? (
                    <span className={`sub ${entity.verified ? 'ok' : 'warn'}`}>
                      {!entity.verified
                        ? 'Check digit does not match: a character may be misread'
                        : entity.text !== entity.value
                          ? `Read as ${entity.text}, corrected using its check digit`
                          : 'Check digit matches'}
                    </span>
                  ) : entity.kind === 'amount' || entity.kind === 'date' ? (
                    <span className="sub">As written: {entity.text}</span>
                  ) : null}
                </span>
                {entity.kind === 'phone' && entity.href ? (
                  <a className="btn btn-ghost btn-sm" href={entity.href}>
                    <Phone size={15} /> Call
                  </a>
                ) : null}
                {entity.kind === 'email' && entity.href ? (
                  <a className="btn btn-ghost btn-sm" href={entity.href}>
                    <Mail size={15} /> Mail
                  </a>
                ) : null}
                {entity.kind === 'url' && entity.href ? (
                  <a className="btn btn-ghost btn-sm" href={entity.href} target="_blank" rel="noopener noreferrer">
                    <ExternalLink size={15} /> Open
                  </a>
                ) : null}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => onCopy(entity.kind === 'amount' ? entity.value : entity.text, ENTITY_LABELS[entity.kind])}>
                  <Copy size={15} /> Copy
                </button>
                {entity.blockId ? (
                  <button type="button" className="ocr-mini" aria-label="Show where it is" title="Show where it is" onClick={() => onShow(entity.blockId!)}>
                    <Locate size={16} />
                  </button>
                ) : null}
              </div>
            ))}
        </div>
      ))}
    </div>
  );
}
