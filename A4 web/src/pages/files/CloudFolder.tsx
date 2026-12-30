import { useId, type CSSProperties } from 'react';

import { kindOfFile, type CloudFile } from '@/lib/cloud-files';
import { FOLDER_ART, FOLDER_COLORS, PAPER_MARKS, type Folder } from '@/lib/cloud-folders';
import './cloud-folder.css';

const pc = (value: number, of: number) => `${(value / of) * 100}%`;
const { width: W, height: H, paper: P } = FOLDER_ART;

/**
 * A folder with up to three of its files in it. Open: the flap tips forward and the papers rise and fan out
 * (also on hover, inside a `.fd-host`). `onPaper` makes the papers buttons; `lifted` is the one being looked at.
 */
export function CloudFolder({ folder, files, count, open, lifted, onPaper }: { folder: Pick<Folder, 'label' | 'color' | 'note'>; files: CloudFile[]; count?: number; open?: boolean; lifted?: string | null; onPaper?: (file: CloudFile) => void }) {
  const gradient = useId();
  const color = FOLDER_COLORS[folder.color];
  // Oldest at the back, so the newest file is in front.
  const papers = files.slice(0, 3).reverse();
  const poses = papers.length ? FOLDER_ART.papers[papers.length - 1] : [];
  return (
    <span className={`fd${open ? ' is-open' : ''}`} style={{ '--fd-a': color.front[0], '--fd-b': color.front[1], '--fd-tilt': `${FOLDER_ART.tilt}deg` } as CSSProperties}>
      <svg className="fd-back" viewBox={`0 0 ${W} ${H}`} aria-hidden>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color.front[1]} />
            <stop offset="0.35" stopColor={color.back} />
          </linearGradient>
        </defs>
        <path d={FOLDER_ART.back} fill={`url(#${gradient})`} />
      </svg>
      {papers.map((file, i) => {
        const pose = poses[i];
        const style = {
          left: pc(P.x, W), top: pc(P.y, H), width: pc(P.width, W), height: pc(P.height, H),
          '--x': pc(pose.x, P.width), '--y': pc(pose.y, P.height), '--turn': `${pose.turn}deg`, '--rest': pc((papers.length - 1 - i) * -3, P.height), '--wait': `${i * 45}ms`,
        } as CSSProperties;
        const cls = `fd-paper${lifted === file.id ? ' is-lifted' : ''}`;
        return onPaper ? (
          <button key={file.id} type="button" className={cls} style={style} title={file.name} aria-label={`Open ${file.name}`} onClick={() => onPaper(file)}>
            <Paper file={file} />
          </button>
        ) : (
          <span key={file.id} className={cls} style={style} aria-hidden>
            <Paper file={file} />
          </span>
        );
      })}
      <span className="fd-front" style={{ top: pc(FOLDER_ART.front.y, H), height: pc(FOLDER_ART.front.height, H) }}>
        {folder.note ? <i className="fd-note">{folder.note}</i> : null}
        <span className="fd-label">
          <b>{folder.label}</b>
          {count === undefined ? null : <small>{count ? `${count} ${count === 1 ? 'file' : 'files'}` : 'Empty'}</small>}
        </span>
      </span>
    </span>
  );
}

function Paper({ file }: { file: CloudFile }) {
  if (file.thumb) return <img src={`data:image/jpeg;base64,${file.thumb}`} alt="" />;
  const mark = PAPER_MARKS[kindOfFile(file)];
  return (
    <span className="fd-page" style={{ '--mark': mark.color } as CSSProperties}>
      <em>{mark.text}</em>
      <b>{file.name.replace(/\.[a-z0-9]{1,5}$/i, '')}</b>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
