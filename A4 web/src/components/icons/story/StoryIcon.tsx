import { createContext, useContext, useLayoutEffect, useRef, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react';

import { parseGlyph, partShows, glyphState } from '@/components/icons/parse';
import { STORY_MOTIONS, STORY_MS, isGroup, storyArt, storyFrame, storyOf, type StoryFrame, type StoryMotion, type StoryName, type StoryNode } from '@/components/icons/story';

import './story.css';
import { takeTurns } from './turns';

/** True inside a <StoryBox>: every glyph in it is drawn as its story icon, filling the box. */
export const StoryContext = createContext(false);
/** Icons that stand above left-aligned text line their left edge up with it. */
const StoryAlign = createContext<'center' | 'start'>('center');

const EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';

const LEAD = 0.16;

function keyframes(motion: StoryMotion): Keyframe[] {
  const frames: StoryFrame[] = STORY_MOTIONS[motion];
  const pose = (f: StoryFrame, offset: number): Keyframe =>
    f.dash === undefined
      ? { offset, easing: EASE, opacity: f.o ?? 1, transform: `translate(${f.x ?? 0}px, ${f.y ?? 0}px) rotate(${f.r ?? 0}deg) scale(${f.sx ?? 1}, ${f.sy ?? 1})` }
      : { offset, easing: EASE, strokeDashoffset: f.dash * 1.1 };
  // It eases from how it rests into the first pose, so nothing jumps when the story starts.
  const when = (at: number) => (at + LEAD) / (1 + LEAD);
  const list = [pose(frames[0].dash === undefined ? { at: 0 } : { at: 0, dash: 0 }, 0), ...frames.map((f) => pose(f, when(f.at)))];
  const last = frames[frames.length - 1];
  if (last.at < 1) list.push(pose(last, 1));
  return list;
}

function play(svg: SVGSVGElement) {
  for (const el of svg.querySelectorAll<SVGElement>('[data-mo]')) {
    el.getAnimations().forEach((a) => a.cancel());
    el.animate(keyframes(el.dataset.mo as StoryMotion), { duration: STORY_MS * (1 + LEAD) });
  }
}

function draw(node: StoryNode, key: number): ReactNode {
  if (!isGroup(node)) return <path key={key} className={`s-${node.paint}`} d={node.d} data-mo={node.motion} pathLength={node.motion ? 1 : undefined} />;
  const kids = node.kids.map(draw);
  if (node.below !== undefined) return <svg key={key} x="0" y={node.below} width="96" height={96 - node.below} viewBox={`0 ${node.below} 96 ${96 - node.below}`} overflow="hidden">{kids}</svg>;
  return (
    <g key={key} data-mo={node.motion} style={{ transformOrigin: `${node.origin[0]}px ${node.origin[1]}px` }}>
      {kids}
    </g>
  );
}

type Props = { name?: StoryName; /** A line glyph; its story drawing is used, or the glyph itself in story colours. */ source?: string; state?: string; size?: number | string; label?: string; className?: string; /** 'start' lines its left edge up with text below it. */ align?: 'center' | 'start' };

/** A story icon: plays when its turn comes (turns.ts), and again when its link or button is pointed at. */
export function StoryIcon({ name, source = '', state, size, label, className, align: own }: Props) {
  const around = useContext(StoryAlign);
  const align = own ?? around;
  const ref = useRef<SVGSVGElement>(null);
  const story = name ?? storyOf(source);

  useLayoutEffect(() => {
    const svg = ref.current;
    if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const again = () => play(svg);
    const leave = takeTurns(svg, again);
    const host = svg.closest('a, button, [role="button"]');
    host?.addEventListener('pointerenter', again);
    return () => {
      leave();
      host?.removeEventListener('pointerenter', again);
    };
  }, [story]);

  const shared = { ref, className: `story${className ? ` ${className}` : ''}`, width: size, height: size, role: label ? 'img' : undefined, 'aria-label': label, 'aria-hidden': label ? undefined : true, focusable: false } as const;
  if (story) {
    const { x, y, side } = storyFrame(story, align);
    return (
      <svg {...shared} viewBox={`${x} ${y} ${side} ${side}`} style={{ '--st-w': (side * 0.038).toFixed(2) } as CSSProperties}>
        {storyArt(story).map(draw)}
      </svg>
    );
  }
  const glyph = parseGlyph(source);
  const now = glyphState(glyph, state, false);
  return (
    <svg {...shared} viewBox="2.2 2.2 19.6 19.6" data-glyph="">
      <g data-mo="tip" style={{ transformOrigin: '12px 12px' }}>
        {glyph.parts.filter((part) => partShows(part, now)).map((part, i) => (
          <path key={i} className={`sg-${part.kind}`} d={part.d} />
        ))}
      </g>
    </svg>
  );
}

/** Where a feature icon stands. No background: the icon itself fills the space. `onGreen` for green cards. */
export function StoryBox({ onGreen, start, className, children, ...rest }: HTMLAttributes<HTMLSpanElement> & { onGreen?: boolean; /** The icon stands above left-aligned text. */ start?: boolean }) {
  return (
    <StoryContext.Provider value>
      <StoryAlign.Provider value={start ? 'start' : 'center'}>
        <span {...rest} className={`story-box${onGreen ? ' on-green' : ''}${className ? ` ${className}` : ''}`}>
          {children}
        </span>
      </StoryAlign.Provider>
    </StoryContext.Provider>
  );
}

export const useStoryBox = () => useContext(StoryContext);
