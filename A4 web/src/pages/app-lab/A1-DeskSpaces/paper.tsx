/** The real A4 page for the address affidavit, drawn at 420 x 594 and scaled to fit. Changed values flash. */
import { motion } from 'motion/react';

export interface AffidavitData {
  name: string;
  relation: 'S/o' | 'D/o' | 'W/o';
  parent: string;
  age: string;
  address: string;
  since: string;
  purpose: string;
  place: string;
  date: string;
}

export const AFFIDAVIT_DEFAULT: AffidavitData = {
  name: 'Ravi Kumar',
  relation: 'S/o',
  parent: 'Suresh Kumar',
  age: '34',
  address: 'H.No. 112, Sector 15, Rohini, New Delhi – 110085',
  since: '2019',
  purpose: 'Bank KYC',
  place: 'New Delhi',
  date: '26 December 2026',
};

function F({ v, empty }: { v: string; empty: string }) {
  return (
    <motion.span key={v} className={v ? 'a1-f' : 'a1-f a1-f-empty'} initial={{ backgroundColor: 'rgba(0,180,81,0.35)' }} animate={{ backgroundColor: 'rgba(0,180,81,0)' }} transition={{ duration: 1.1 }}>
      {v || empty}
    </motion.span>
  );
}

export function AffidavitPage({ d, width }: { d: AffidavitData; width: number }) {
  const s = width / 420;
  return (
    <div className="a1-paper-wrap" style={{ width, height: 594 * s }}>
      <div className="a1-paper" style={{ transform: `scale(${s})` }}>
        <div className="a1-paper-stamp">
          <span>INDIA NON JUDICIAL</span>
          <b>₹ 10 · e-Stamp</b>
          <i>Space for stamp paper</i>
        </div>
        <h3>AFFIDAVIT</h3>
        <h4>(Proof of residential address)</h4>
        <p>
          I, <F v={d.name} empty="__________" />, {d.relation} <F v={d.parent} empty="__________" />, aged about <F v={d.age} empty="__" /> years, residing at{' '}
          <F v={d.address} empty="____________________" />, do hereby solemnly affirm and declare as under:
        </p>
        <ol>
          <li>
            That I am a citizen of India and I have been residing at the above address since <F v={d.since} empty="____" />.
          </li>
          <li>
            That this affidavit is required for <F v={d.purpose} empty="__________" /> and may be used for that purpose.
          </li>
          <li>That the statements made above are true and correct to the best of my knowledge and belief, and nothing has been concealed.</li>
        </ol>
        <h5>VERIFICATION</h5>
        <p>
          Verified at <F v={d.place} empty="______" /> on <F v={d.date} empty="__________" /> that the contents of the above affidavit are true and correct to my
          knowledge and nothing material has been concealed therefrom.
        </p>
        <div className="a1-paper-foot">
          <div className="a1-paper-notary">
            <span>Notary / Oath Commissioner</span>
          </div>
          <div>
            <span className="a1-paper-line" />
            DEPONENT
          </div>
        </div>
      </div>
    </div>
  );
}
