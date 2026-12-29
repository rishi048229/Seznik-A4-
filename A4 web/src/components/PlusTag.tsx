import { Lock } from '~/components/icons/glyph';
import './plus-tag.css';

/** The small gold "Plus" tag on a feature a free account does not have. Its row or button opens /account/plus. */
export function PlusTag() {
  return (
    <span className="plus-tag">
      <Lock size={10} aria-hidden /> PLUS
    </span>
  );
}
