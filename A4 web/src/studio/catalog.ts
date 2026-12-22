import { createStore } from '~/lib/store';
import { HOME_SECTIONS, QUICK_ACTIONS, type Tone } from '~/studio/data';

/**
 * Every tool the studio links to, once: the + menu (QUICK_ACTIONS, most used first, with hints) and then the
 * home sections' items, de-duplicated by route. Read from ~/studio/data on each call, so tools other pages
 * add there show up in Create, search and pins without changes here.
 */
export type CatalogTool = { key: string; label: string; hint?: string; to: string; tag?: string; section?: string; tone?: Tone };

const pathOf = (to: string) => to.split(/[?#]/)[0];

export function studioCatalog(): CatalogTool[] {
  const seen = new Set<string>();
  const out: CatalogTool[] = [];
  const sectionOf = new Map<string, { title: string; tone: Tone }>();
  for (const section of HOME_SECTIONS) for (const item of section.items) if (!sectionOf.has(item.to)) sectionOf.set(item.to, { title: section.title, tone: section.tone });
  for (const action of QUICK_ACTIONS) {
    if (seen.has(action.to)) continue;
    seen.add(action.to);
    const home = sectionOf.get(action.to);
    out.push({ key: action.key, label: action.label, hint: action.hint, to: action.to, section: home?.title, tone: home?.tone });
  }
  for (const section of HOME_SECTIONS) {
    for (const item of section.items) {
      if (seen.has(item.to)) continue;
      seen.add(item.to);
      out.push({ key: item.key, label: item.label, to: item.to, tag: item.tag, section: section.title, tone: section.tone });
    }
  }
  return out;
}

/** Search across label, hint and section; every word must match somewhere. */
export function searchCatalog(tools: CatalogTool[], query: string): CatalogTool[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return tools;
  return tools
    .map((tool) => {
      const label = tool.label.toLowerCase();
      const hay = `${label} ${tool.hint ?? ''} ${tool.section ?? ''} ${tool.key}`.toLowerCase();
      if (!words.every((word) => hay.includes(word))) return null;
      const score = label.startsWith(words[0]) ? 0 : label.includes(words[0]) ? 1 : 2;
      return { tool, score };
    })
    .filter((hit): hit is { tool: CatalogTool; score: number } => hit !== null)
    .sort((a, b) => a.score - b.score)
    .map((hit) => hit.tool);
}

/** True when `pathname` is the tool's page (or below it). */
export function isToolPath(pathname: string, to: string) {
  const path = pathOf(to);
  return pathname === path || (path !== '/' && pathname.startsWith(`${path}/`));
}

/* ---------- Pinned tools (sidebar), kept in this browser ---------- */

/** What most people print first: PDFs, their own designs, scans and ID copies. */
const DEFAULT_PINS = ['/print', '/canvas', '/scan', '/id-photos'];
const pins = createStore<{ items: string[] }>('a4.studio.pins.v1', { items: DEFAULT_PINS });

export const usePins = () => pins.use().items;

export function togglePin(to: string) {
  pins.set((prev) => ({ items: prev.items.includes(to) ? prev.items.filter((item) => item !== to) : [...prev.items, to].slice(-12) }));
}

/* ---------- Sidebar: expanded or slim rail, remembered ---------- */

export type SideMode = 'open' | 'rail';
const side = createStore<{ mode: SideMode }>('a4.studio.side.v1', { mode: 'open' });

export const useSideMode = () => side.use().mode;
export const setSideMode = (mode: SideMode) => side.set({ mode });
