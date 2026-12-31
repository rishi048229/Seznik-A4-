import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { Link } from 'react-router';

import type { StoryName } from '@/components/icons/story';
import { Plus } from '~/components/icons/glyph';
import { StoryIcon } from '~/components/icons/story/StoryIcon';
import { EASE } from '~/components/motion';
import { printerIconState } from '~/components/studio/PrinterChip';
import { usePrinter } from '~/lib/printer';
import './dock.css';

export type DockMode = 'peek' | 'none';

type Item = { id: string; label: string; icon: StoryName; to?: string; /** What a screen reader and the pointer hear when the name alone says too little. */ full?: string; /** Not in the phone's tab bar. */ desk?: boolean; order: number };
type Tool = { label: string; icon: StoryName; to: string };
type Group = { id: string; title?: string; items: Item[]; tools?: Tool[] };

const GROUPS: Group[] = [
  { id: 'home', items: [{ id: 'home', label: 'Home', icon: 'home', to: '/workspace', order: 1 }] },
  {
    id: 'make',
    title: 'Make a page',
    items: [
      { id: 'create', label: 'Create', icon: 'sparkles', order: 3 },
      { id: 'canvas', label: 'Canvas', icon: 'canvas', to: '/canvas', order: 2 },
      { id: 'templates', label: 'Templates', icon: 'templates', to: '/templates', desk: true, order: 6 },
    ],
    tools: [
      { label: 'Study sheets', icon: 'study', to: '/study' },
      { label: 'Kids sheets', icon: 'kids', to: '/kids' },
      { label: 'Agreements', icon: 'legal', to: '/agreements' },
      { label: 'GST bills', icon: 'bill', to: '/bills' },
    ],
  },
  {
    id: 'files',
    title: 'Work on a file',
    items: [
      { id: 'pdf', label: 'PDF', full: 'PDF and converters', icon: 'convert', to: '/pdf', desk: true, order: 7 },
      { id: 'cloud', label: 'Cloud', full: 'Cloud files', icon: 'cloud', to: '/files', desk: true, order: 8 },
    ],
    tools: [
      { label: 'Edit PDF', icon: 'edit', to: '/pdf/edit' },
      { label: 'Word to PDF', icon: 'docs', to: '/pdf/word' },
      { label: 'Images to PDF', icon: 'images', to: '/pdf/images' },
      { label: 'Scan', icon: 'scan', to: '/scan' },
    ],
  },
  {
    id: 'print',
    title: 'Print it',
    items: [
      { id: 'jobs', label: 'Jobs', full: 'Print jobs', icon: 'clock', to: '/jobs', order: 4 },
      { id: 'printer', label: 'Printer', icon: 'print', to: '/printer', desk: true, order: 9 },
    ],
    tools: [
      { label: 'Print a file', icon: 'doc', to: '/print' },
      { label: 'Photo', icon: 'image', to: '/print?photo=1' },
      { label: 'ID photos', icon: 'idPhoto', to: '/id-photos' },
    ],
  },
  { id: 'me', items: [{ id: 'me', label: 'Me', icon: 'user', to: '/profile', order: 5 }] },
];

export const DOCK_ROUTES = GROUPS.flatMap((group) => group.items.flatMap((item) => (item.to ? [item.to] : [])));

type LaunchFrom = { id: number; box: DOMRect; icon: StoryName };

/**
 * The bar at the bottom: buttons joined by what they are for (make, files, print). Pointing at a group shows the
 * tools that belong to it, and a page opened from here grows out of the button that was pressed.
 */
export function Dock({ active, pathname, mode, createOpen, onPlus }: { active: string; pathname: string; mode: DockMode; createOpen: boolean; onPlus: () => void }) {
  const printer = usePrinter();
  const reduce = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const peek = usePeek(mode === 'peek', wrap);
  const { group, open, closeSoon, close } = useGroup();
  const [launch, setLaunch] = useState<LaunchFrom | null>(null);
  const launched = useCallback(() => setLaunch(null), []);

  useEffect(close, [pathname, createOpen, close]);
  useEffect(() => {
    if (!peek) close();
  }, [peek, close]);

  const state = printerIconState(printer.status);
  const on = printer.status === 'connected' || printer.status === 'printing';
  const printerName = on ? `${printer.device?.modelLabel ?? printer.device?.name ?? 'Printer'}, ${printer.status === 'printing' ? 'printing' : 'ready'}` : 'Connect printer';

  const go = (event: MouseEvent<HTMLElement>, to: string, icon: StoryName) => {
    close();
    // A new tab, or the page that is already open: nothing to animate.
    if (reduce || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || to.split('?')[0] === pathname) return;
    const box = event.currentTarget.getBoundingClientRect();
    setLaunch((last) => ({ id: (last?.id ?? 0) + 1, box, icon }));
  };

  return (
    <>
      {launch ? <Launch key={launch.id} from={launch} onDone={launched} /> : null}
      {mode === 'none' ? null : (
        <>
          <div ref={wrap} className={`sx-dock-wrap is-${mode}${peek ? ' is-up' : ''}`}>
            <nav className="sx-dock" aria-label="Quick switch" onKeyDown={(event) => event.key === 'Escape' && close()}>
              {GROUPS.map((entry) => (
                <div
                  key={entry.id}
                  className={`sx-dock-group${entry.tools ? ' is-joined' : ''}${group === entry.id ? ' is-open' : ''}`}
                  onPointerEnter={(event: ReactPointerEvent) => event.pointerType !== 'touch' && open(entry.tools && !createOpen ? entry.id : null)}
                  onPointerLeave={closeSoon}
                  onFocus={(event) => (event.target as HTMLElement).matches(':focus-visible') && open(entry.tools && !createOpen ? entry.id : null)}
                  onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && closeSoon()}>
                  {entry.items.map((item) => {
                    const plus = !item.to;
                    const isOn = !plus && item.to === active;
                    const className = `sx-dock-btn${isOn ? ' is-on' : ''}${plus ? ' is-plus' : ''}${item.desk ? ' is-desk' : ''}`;
                    const name = item.id === 'printer' ? printerName : (item.full ?? item.label);
                    const body = (
                      <>
                        {isOn ? <motion.span layoutId="sx-dock-on" className="sx-dock-on" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36 }} /> : null}
                        <span className="sx-dock-ico">
                          {plus ? (
                            <motion.span className="sx-dock-plus" animate={{ rotate: createOpen ? 135 : 0 }} transition={reduce ? { duration: 0 } : { duration: 0.28, ease: EASE }}>
                              <Plus size={26} />
                            </motion.span>
                          ) : (
                            <StoryIcon name={item.icon} />
                          )}
                          {item.id === 'printer' && state !== 'off' ? <span className={`sx-dock-dot is-${state}`} /> : null}
                        </span>
                        <span className="sx-dock-label">{plus && createOpen ? 'Close' : item.label}</span>
                      </>
                    );
                    const style = { '--o': item.order } as CSSProperties;
                    return item.to ? (
                      <Link key={item.id} to={item.to} className={className} style={style} title={item.id === 'printer' ? printerName : undefined} aria-label={name} aria-current={isOn ? 'page' : undefined} onClick={(event) => go(event, item.to!, item.icon)}>
                        {body}
                      </Link>
                    ) : (
                      <button key={item.id} type="button" className={className} style={style} onClick={onPlus} aria-expanded={createOpen} aria-haspopup="dialog" aria-label={createOpen ? 'Close the create menu' : 'Create something to print'}>
                        {body}
                      </button>
                    );
                  })}
                  <AnimatePresence>
                    {entry.tools && group === entry.id ? (
                      <motion.div
                        className="sx-dock-panel"
                        initial={reduce ? false : { opacity: 0, y: 14, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 8, scale: 0.97, transition: { duration: 0.12 } }}
                        transition={{ duration: 0.26, ease: EASE }}>
                        <div className="sx-dock-card">
                          <p>{entry.title}</p>
                          <div>
                            {entry.tools.map((tool) => (
                              <Link key={tool.to} to={tool.to} className="sx-dock-tool" onClick={(event) => go(event, tool.to, tool.icon)}>
                                <StoryIcon name={tool.icon} size={34} />
                                <span>{tool.label}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              ))}
            </nav>
          </div>
          <span className="sx-dock-handle" aria-hidden />
        </>
      )}
    </>
  );
}

/** The sheet that grows from the pressed button to the whole page, carrying its icon, then clears to show the page. */
function Launch({ from, onDone }: { from: LaunchFrom; onDone: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = sheet.current;
    const icon = mark.current;
    if (!el || !icon) return;
    const area = el.getBoundingClientRect();
    const { box } = from;
    const inset = [box.top - area.top, area.right - box.right, area.bottom - box.bottom, box.left - area.left].map((n) => `${Math.max(0, n)}px`).join(' ');
    const x = box.left + box.width / 2 - (area.left + area.width / 2);
    const y = box.top + box.height / 2 - (area.top + area.height / 2);
    const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const runs = [
      el.animate([{ clipPath: `inset(${inset} round 18px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 420, easing: ease, fill: 'both' }),
      icon.animate([{ transform: `translate(${x}px, ${y}px) scale(0.42)` }, { transform: 'translate(0px, 0px) scale(1)' }], { duration: 420, easing: ease, fill: 'both' }),
      el.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 360, duration: 240, easing: 'ease-out', fill: 'forwards' }),
    ];
    runs[2].onfinish = onDone;
    return () => runs.forEach((run) => run.cancel());
  }, [from, onDone]);
  return (
    <div ref={sheet} className="sx-launch" aria-hidden>
      <span ref={mark}>
        <StoryIcon name={from.icon} size={76} />
      </span>
    </div>
  );
}

/** Which group's tools are showing. Leaving waits a moment, so the pointer can cross to the panel. */
function useGroup() {
  const [group, setGroup] = useState<string | null>(null);
  const timer = useRef(0);
  const open = useCallback((id: string | null) => {
    window.clearTimeout(timer.current);
    setGroup(id);
  }, []);
  const close = useCallback(() => open(null), [open]);
  const closeSoon = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setGroup(null), 140);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { group, open, close, closeSoon };
}

/** On desktop the dock rises while the pointer is at the bottom edge near it, and stays for its open panel. */
function usePeek(enabled: boolean, wrap: RefObject<HTMLDivElement | null>) {
  const [peek, setPeek] = useState(false);
  const shown = useRef(false);
  useEffect(() => {
    shown.current = false;
    setPeek(false);
    if (!enabled) return;
    const wide = window.matchMedia('(min-width: 1000px) and (hover: hover)');
    const onMove = (event: PointerEvent) => {
      if (!wide.matches || event.pointerType === 'touch') return;
      const box = wrap.current?.querySelector('.sx-dock')?.getBoundingClientRect();
      if (!box) return;
      const zone = shown.current ? box.height + 44 : 18;
      const over = shown.current && event.target instanceof Element && event.target.closest('.sx-dock-panel') !== null;
      const near = over || (window.innerHeight - event.clientY <= zone && event.clientX >= box.left - 40 && event.clientX <= box.right + 40);
      if (near !== shown.current) {
        shown.current = near;
        setPeek(near);
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [enabled, wrap]);
  return peek;
}
