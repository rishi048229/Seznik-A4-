import { Cloud, Download, WifiOff, Monitor, type LucideIcon } from '~/components/icons/glyph';

import './where-kept.css';

/** In a few words: where a person's work is, on Free and on Plus. Me and Account show it. */
export function WhereKept({ plus }: { plus: boolean }) {
  const lines: { icon: LucideIcon; title: string; text: string }[] = [
    { icon: Monitor, title: 'On this computer', text: 'What you make is saved in this browser. Clearing the browser’s data removes it.' },
    { icon: WifiOff, title: 'Works without internet', text: 'After you sign in once, make and print with no network.' },
    plus
      ? { icon: Cloud, title: 'Copied to your cloud', text: 'Plus keeps a copy in your own account, so your other devices show it too.' }
      : { icon: Cloud, title: 'Nothing is uploaded', text: 'We keep only your sign-in details, signed-in devices and daily tool counts. Cloud comes with Plus.' },
    { icon: Download, title: 'Files you download', text: 'They go to your Downloads folder and stay yours.' },
  ];
  return (
    <ul className="glass-card wk">
      {lines.map((line) => (
        <li key={line.title}>
          <line.icon size={20} aria-hidden />
          <span>
            <b className="small">{line.title}</b>
            <span className="caption">{line.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
