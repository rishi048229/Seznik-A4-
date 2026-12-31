import {
  CalendarClock,
  ClipboardSignature,
  Droplets,
  Flame,
  Heart,
  IndianRupee,
  Library,
  Printer,
  Ruler,
  Search,
  Upload,
  Users,
  Stencil,
  Tattoo,
} from '~/components/icons/glyph';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';

import { TATTOO_CATEGORIES, type TattooCategory } from '@/constants/tattoos/types';
import { EASE } from '~/components/motion';
import { useToast } from '~/components/ui';
import { toCanvas, loadImage } from '~/lib/stencil';
import { customDesigns, getTattooCatalog, matchesQuery, saveCustomTattoo, tattooSrc, useCustomTattoos, useFavorites } from '~/lib/tattoos';
import { useStudio } from '~/lib/tattooStudio';
import './tattoo.css';

type Tool = { to: string; title: string; caption: string; icon: ReactNode; color: string; badge?: string };

const TOOLS: Tool[] = [
  { to: '/tattoo/stencil', title: 'Stencil maker', caption: 'Photo, drawing or SVG into clean linework, true to size', icon: <Stencil size={22} />, color: '#e24a6a', badge: 'Pro' },
  { to: '#flash', title: 'Flash library', caption: 'Hand-picked designs, size and print in one tap', icon: <Tattoo size={22} />, color: '#7a5cff' },
  { to: '/tattoo/clients', title: 'Clients & sessions', caption: 'Design, placement, size, date and notes per session', icon: <Users size={22} />, color: '#2f9e6b' },
  { to: '/tattoo/papers?doc=consent', title: 'Consent form', caption: 'Health check, initials and signature', icon: <ClipboardSignature size={22} />, color: '#d9822b' },
  { to: '/tattoo/papers?doc=aftercare', title: 'Aftercare card', caption: 'English and हिन्दी, two to a sheet', icon: <Droplets size={22} />, color: '#2b8fd9' },
  { to: '/tattoo/papers?doc=appointment', title: 'Appointment cards', caption: 'Ten cards per A4, cut and hand out', icon: <CalendarClock size={22} />, color: '#b05cd6' },
  { to: '/tattoo/papers?doc=estimate', title: 'Price estimate', caption: 'Itemised quote with deposit and terms', icon: <IndianRupee size={22} />, color: '#c9a227' },
  { to: '/tattoo/paper', title: 'Stencil paper', caption: 'Heat presets and a test strip for your paper', icon: <Flame size={22} />, color: '#ff7a5c' },
];

const QUICK_SIZES = [5, 9, 13] as const;

/** The Tattoos tab, rebuilt as an artist's desk: stencil maker, client papers, paper presets, then the flash library. */
export function Tattoos() {
  const catalog = useMemo(() => getTattooCatalog(), []);
  const favorites = useFavorites();
  const mine = useCustomTattoos();
  const studio = useStudio();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TattooCategory>('All');
  const [quickCm, setQuickCm] = useState<number>(9);
  const [toast, showToast] = useToast();
  const navigate = useNavigate();
  const upload = useRef<HTMLInputElement>(null);
  const flashRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const upcoming = studio.items.filter((item) => item.status === 'booked').length;

  const visible = useMemo(() => {
    const all = [...customDesigns(mine), ...catalog];
    return all.filter((item) => {
      if (!matchesQuery(item, query)) return false;
      if (category === 'All') return true;
      if (category === 'Yours') return Boolean(item.custom) || favorites.includes(item.id);
      return item.category === category;
    });
  }, [catalog, category, mine, favorites, query]);

  async function addOwn(file: File) {
    try {
      const url = URL.createObjectURL(file);
      const image = await loadImage(url);
      URL.revokeObjectURL(url);
      // Kept in this browser; 1400 px is plenty for a 19 cm print and keeps storage small.
      const canvas = toCanvas(image, 1400);
      const id = `custom-${Date.now()}`;
      saveCustomTattoo({ id, name: file.name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40) || 'My design', uri: canvas.toDataURL('image/png'), createdAt: Date.now() });
      navigate(`/tattoo/${id}`);
    } catch (error) {
      showToast(error instanceof DOMException ? 'This browser’s storage is full. Remove an old design first.' : error instanceof Error ? error.message : 'Could not add that picture');
    }
  }

  const appear = (index: number) =>
    reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.42, ease: EASE, delay: 0.05 + index * 0.04 } };

  return (
    <div className="studio-home ink-page">
      <motion.section className="ink-hero" {...appear(0)}>
        <div>
          <p className="ink-eyebrow">Tattoo studio</p>
          <h1>Your stencil desk</h1>
          <p className="lead">
            Turn any reference into clean stencil lines, print them true to size on thermal stencil paper, and keep every client’s consent, aftercare and
            session in one place.
          </p>
          <div className="ink-stats">
            <span className="ink-stat">
              <Library size={14} /> {catalog.length} flash designs
            </span>
            <span className="ink-stat">
              <Ruler size={14} /> True size in cm
            </span>
            <span className="ink-stat">
              <Users size={14} /> {upcoming ? `${upcoming} booked` : 'Client records'}
            </span>
          </div>
          <div className="ink-cta">
            <Link to="/tattoo/stencil" className="ink-btn ink-btn-hot">
              <Stencil size={18} /> Make a stencil
            </Link>
            <Link to="/tattoo/clients" className="ink-btn ink-btn-ghost">
              <Users size={18} /> New client
            </Link>
            <button type="button" className="ink-btn ink-btn-ghost" onClick={() => upload.current?.click()}>
              <Upload size={18} /> Your artwork
            </button>
          </div>
        </div>
        <HeroArt reduce={Boolean(reduce)} />
      </motion.section>
      <input
        ref={upload}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void addOwn(file);
        }}
      />

      <section className="ink-tools" aria-label="Workspace tools">
        {TOOLS.map((tool, index) => {
          const body = (
            <>
              <span className="glow" style={{ background: tool.color }} />
              {tool.badge ? <span className="badge">{tool.badge}</span> : null}
              <motion.span
                className="ink-tool-icon"
                style={{ background: tool.color }}
                animate={reduce ? undefined : { y: [0, -3, 0] }}
                transition={reduce ? undefined : { duration: 2.6, repeat: Infinity, ease: 'easeInOut', delay: index * 0.22 }}>
                {tool.icon}
              </motion.span>
              <b>{tool.title}</b>
              <span className="caption">{tool.caption}</span>
            </>
          );
          return (
            <motion.div key={tool.title} {...appear(index + 1)}>
              {tool.to.startsWith('#') ? (
                <button type="button" className="ink-tool" style={{ width: '100%' }} onClick={() => flashRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })}>
                  {body}
                </button>
              ) : (
                <Link to={tool.to} className="ink-tool">
                  {body}
                </Link>
              )}
            </motion.div>
          );
        })}
      </section>

      <section id="flash" ref={flashRef} className="ink-page" style={{ gap: 14 }}>
        <div className="ink-section-head">
          <div>
            <p className="label peach-label">Flash library</p>
            <h2>Pick, size, print</h2>
          </div>
          <div className="ink-quick" role="group" aria-label="Quick print size">
            <span>Quick print size</span>
            {QUICK_SIZES.map((cm) => (
              <button key={cm} type="button" aria-pressed={quickCm === cm} onClick={() => setQuickCm(cm)}>
                {cm} cm
              </button>
            ))}
          </div>
        </div>

        <label className="search-box">
          <Search size={20} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search: rose, lion, Om, skull…" aria-label="Search tattoo designs" />
        </label>

        <div className="chip-row" role="group" aria-label="Styles">
          {TATTOO_CATEGORIES.map((item) => (
            <button key={item} type="button" className="chip-btn" aria-pressed={category === item} onClick={() => setCategory(item)}>
              {item === 'Yours' ? <Heart size={14} /> : null}
              {item}
            </button>
          ))}
        </div>
        <p className="caption">
          {visible.length} {visible.length === 1 ? 'design' : 'designs'} · tap a design for every option, or Print for {quickCm} cm straight away
        </p>

        {visible.length === 0 ? (
          <div className="card empty">
            <Search size={30} />
            <p>No designs. Try another style or word.</p>
          </div>
        ) : (
          <div className="flash-grid">
            {visible.map((item, index) => (
              <motion.div
                key={item.id}
                className="ink-flash"
                initial={reduce || index > 17 ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE, delay: Math.min(index, 17) * 0.025 }}>
                <Link to={`/tattoo/${item.id}`} className="flash-tile" aria-label={item.name}>
                  {favorites.includes(item.id) ? <Heart size={15} className="flash-heart" fill="currentColor" /> : null}
                  <img src={tattooSrc(item)} alt="" loading="lazy" />
                  <span className="caption">{item.name}</span>
                </Link>
                <Link to={`/tattoo/${item.id}?cm=${quickCm}`} className="ink-print" aria-label={`Print ${item.name} at ${quickCm} cm`}>
                  <Printer size={12} /> {quickCm} cm
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </section>
      {toast}
    </div>
  );
}

/** A rose outline drawn by a glowing needle, on a loop. */
function HeroArt({ reduce }: { reduce: boolean }) {
  const path =
    'M150 60 C 120 40, 80 60, 92 100 C 60 100, 52 150, 96 160 C 92 200, 140 214, 150 184 C 160 214, 208 200, 204 160 C 248 150, 240 100, 208 100 C 220 60, 180 40, 150 60 Z M150 184 C 146 220, 150 250, 152 280 M152 236 C 128 226, 112 232, 100 246 M152 252 C 178 244, 196 250, 206 262';
  return (
    <div className="ink-hero-art" aria-hidden>
      <svg viewBox="0 0 300 300">
        <defs>
          <linearGradient id="ink-line" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#ffd2c4" />
            <stop offset="1" stopColor="#ff7a5c" />
          </linearGradient>
        </defs>
        <circle cx="150" cy="150" r="128" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1.5" strokeDasharray="4 8" />
        <motion.path
          d={path}
          fill="none"
          stroke="url(#ink-line)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={reduce ? undefined : { pathLength: [0, 1, 1] }}
          transition={reduce ? undefined : { duration: 5.5, times: [0, 0.75, 1], repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </div>
  );
}
