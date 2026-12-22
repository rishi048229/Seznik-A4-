/** Small drawn A4 pages (HTML/CSS only) for each kind of printable. Decorative. */
import type { DocKind } from './content';

const lines = (n: number, cls = '') => Array.from({ length: n }, (_, i) => <span key={i} className={`ln ${cls}`} style={{ width: `${62 + ((i * 37) % 34)}%` }} />);

export function Sheet({ kind, className = '' }: { kind: DocKind; className?: string }) {
  return (
    <div className={`v7-sheetmini k-${kind} ${className}`} aria-hidden>
      {kind === 'bill' ? (
        <>
          <span className="hd" />
          <span className="ln" style={{ width: '45%' }} />
          <div className="tbl">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i}>
                <i />
                <i />
              </span>
            ))}
          </div>
          <span className="tot" />
          <span className="qr" />
        </>
      ) : null}
      {kind === 'resume' ? (
        <>
          <div className="rs-top">
            <span className="av" />
            <div>
              <span className="hd" />
              <span className="ln" style={{ width: '70%' }} />
            </div>
          </div>
          <span className="sec" />
          {lines(3)}
          <span className="sec" />
          {lines(4)}
        </>
      ) : null}
      {kind === 'agreement' ? (
        <>
          <span className="hd c" />
          {lines(9)}
          <div className="sigs">
            <span />
            <span />
          </div>
        </>
      ) : null}
      {kind === 'label' ? (
        <div className="lbl">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i}>
              <i />
              <b />
            </span>
          ))}
        </div>
      ) : null}
      {kind === 'poster' ? (
        <div className="pst">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} />
          ))}
          <b>SALE</b>
        </div>
      ) : null}
      {kind === 'worksheet' ? (
        <>
          <span className="hd" />
          <div className="trace">
            {['A', 'a', 'B', 'b'].map((c) => (
              <span key={c}>
                {c}
                {c}
                {c}
              </span>
            ))}
          </div>
          <div className="sums">
            {['3+4=', '5+2=', '6+1=', '2+7='].map((c) => (
              <span key={c}>{c}</span>
            ))}
          </div>
        </>
      ) : null}
      {kind === 'photo' ? (
        <div className="ph">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i}>
              <i />
            </span>
          ))}
        </div>
      ) : null}
      {kind === 'biodata' ? (
        <>
          <span className="orn" />
          <span className="hd c" />
          <span className="av c" />
          {lines(7)}
        </>
      ) : null}
      {kind === 'tag' ? (
        <div className="tags">
          {['₹49', '₹120', '₹35', '₹299', '₹80', '₹15'].map((p) => (
            <span key={p}>
              <small>MRP</small>
              {p}
            </span>
          ))}
        </div>
      ) : null}
      {kind === 'design' ? (
        <div className="dsg">
          <span className="t">Grand opening</span>
          <span className="circ" />
          <span className="sq" />
          <span className="qr" />
          <span className="sel" />
        </div>
      ) : null}
      {kind === 'pdf' ? (
        <>
          <span className="pdf-badge">PDF</span>
          <span className="hd" />
          {lines(10)}
        </>
      ) : null}
    </div>
  );
}
