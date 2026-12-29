/** /dev/icon-lab-2 (development only): four professional icon looks on a phone Home screen, to choose from. */
import { SETS, type SetId } from './data';
import './icon-lab-2.css';

type Look = { n: number; id: string; name: string; note: string; set: SetId };
const LOOKS: Look[] = [
  { n: 7, id: 'duo', name: 'Emerald Duotone', note: 'Two soft greens, no outlines. Calm and premium.', set: 'solar' },
  { n: 8, id: 'line', name: 'Fine Line Duotone', note: 'Thin, even lines with a light green fill. Formal and classic.', set: 'ph' },
  { n: 9, id: 'solid', name: 'Green Tiles', note: 'White icons on solid green tiles. The strongest brand look.', set: 'ms' },
  { n: 10, id: 'colour', name: 'Colour Tiles', note: 'White icons, one calm colour for each tool. The easiest to tell apart.', set: 'solarBold' },
];
const TOOLS: [string, string][] = [['canvas', 'Canvas'], ['pdf', 'PDF editor'], ['convert', 'Convert'], ['scan', 'Scan'], ['templates', 'Templates'], ['photos', 'ID photos'], ['extract', 'Extract'], ['bills', 'GST bills'], ['resume', 'Resume'], ['kids', 'Kids'], ['study', 'Study'], ['legal', 'Legal']];
const HUES: Record<string, [string, string]> = { canvas: ['#8b6cf0', '#6a49d6'], pdf: ['#f0705a', '#d64a33'], convert: ['#3f8cf4', '#2268d8'], scan: ['#18b8a6', '#0b9184'], templates: ['#f5a93b', '#dd8413'], photos: ['#ec6a9c', '#cf4379'], extract: ['#5b7083', '#3e5163'], bills: ['#1fbf68', '#07944a'], resume: ['#4a7bd8', '#2f5cb6'], kids: ['#ff9152', '#ec6a24'], study: ['#5a6cf0', '#3e4ed0'], legal: ['#1c9a5b', '#0a713e'] };

function Icon({ set, k, size }: { set: SetId; k: string; size: number }) {
  const s = SETS[set];
  return <svg width={size} height={size} viewBox={`0 0 ${s.size} ${s.size}`} aria-hidden dangerouslySetInnerHTML={{ __html: s.icons[k] ?? '' }} />;
}

function Phone({ look, dark }: { look: Look; dark?: boolean }) {
  return (
    <div className={`il2-phone il2-${look.id}${dark ? ' dark' : ''}`}>
      <div className="il2-head">
        <b>Good morning</b>
        <span className="il2-round"><Icon set={look.set} k="bluetooth" size={20} /></span>
      </div>
      <div className="il2-search"><Icon set={look.set} k="search" size={19} /> Search tools and templates</div>
      <div className="il2-printer">
        <span className="il2-big"><Icon set={look.set} k="print" size={30} /></span>
        <span><b>Seznik A4 Lite</b><small>Connected, ready to print</small></span>
        <Icon set={look.set} k="cloud" size={22} />
      </div>
      <div className="il2-grid">
        {TOOLS.map(([k, label]) => (
          <span key={k} className="il2-tool">
            <i style={look.id === 'colour' ? { background: `linear-gradient(160deg, ${HUES[k][0]}, ${HUES[k][1]})` } : undefined}>
              <Icon set={look.set} k={k} size={look.id === 'duo' || look.id === 'line' ? 32 : 28} />
            </i>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

export function IconLab2() {
  return (
    <main className="il2">
      <h1>Choose the icons</h1>
      <p>Four professional looks on the Home screen, light and dark. Tell me the number.</p>
      {LOOKS.map((l) => (
        <section key={l.id} id={`look-${l.n}`}>
          <h2><em>{l.n}</em>{l.name}<small>{l.note}</small></h2>
          <div className="il2-pair"><Phone look={l} /><Phone look={l} dark /></div>
        </section>
      ))}
    </main>
  );
}
