/** Small but real-looking page previews for templates and recent pages (A1). */
export type MiniKind = 'receipt' | 'bio' | 'grid' | 'letter' | 'trace' | 'affidavit' | 'sheet';

export function MiniDoc({ kind }: { kind: MiniKind }) {
  return (
    <span className={`a1-md ${kind}`}>
      {kind === 'receipt' && (
        <>
          <b className="t">RENT RECEIPT</b>
          <small>No. 12 · Dec 2026</small>
          <span className="ln" />
          <span className="kv">
            <i>Received from</i>
            <em>Amit Verma</em>
          </span>
          <span className="kv">
            <i>For</i>
            <em>Flat 3B, Dec</em>
          </span>
          <b className="amt">₹ 12,500</b>
          <span className="stamp">Revenue stamp</span>
        </>
      )}
      {kind === 'bio' && (
        <>
          <b className="t c">|| श्री गणेशाय नमः ||</b>
          <span className="ph" />
          <b className="t c">BIODATA</b>
          {['Name', 'Born', 'Height', 'Education', 'Family'].map((k) => (
            <span key={k} className="kv">
              <i>{k}</i>
              <em />
            </span>
          ))}
        </>
      )}
      {kind === 'grid' && (
        <>
          <b className="t">TIMETABLE · 5A</b>
          <span className="gr">
            {Array.from({ length: 30 }, (_, k) => (
              <i key={k} className={k < 6 ? 'h' : k % 7 === 0 ? 'f' : ''} />
            ))}
          </span>
        </>
      )}
      {kind === 'letter' && (
        <>
          <span className="lh">
            <i />
            <b>Sharma & Associates</b>
          </span>
          <span className="ln" />
          <b className="t">LEGAL NOTICE</b>
          <em className="w" />
          <em className="w" />
          <em className="w s" />
          <em className="w" />
          <em className="w s" />
        </>
      )}
      {kind === 'trace' && (
        <>
          <b className="t c">अ आ इ</b>
          <span className="tr">
            <i>अ</i>
            <i className="d">अ</i>
            <i className="d">अ</i>
          </span>
          <span className="rule" />
          <span className="rule" />
        </>
      )}
      {kind === 'affidavit' && (
        <>
          <span className="stp" />
          <b className="t c">AFFIDAVIT</b>
          <em className="w" />
          <em className="w" />
          <em className="w s" />
          <em className="w" />
          <span className="sig" />
        </>
      )}
      {kind === 'sheet' && (
        <>
          <b className="t">Fractions · Class 4</b>
          {['½ + ¼ =', '⅓ + ⅓ =', '¾ − ½ ='].map((q) => (
            <span key={q} className="q">
              {q}
              <i />
            </span>
          ))}
        </>
      )}
    </span>
  );
}
