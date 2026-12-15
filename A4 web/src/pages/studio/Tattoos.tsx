import { Heart, Search, Upload, WandSparkles } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { TATTOO_CATEGORIES, type TattooCategory } from '@/constants/tattoos/types';
import { EASE } from '~/components/motion';
import { useToast } from '~/components/ui';
import { toCanvas, loadImage } from '~/lib/stencil';
import { customDesigns, getTattooCatalog, matchesQuery, saveCustomTattoo, tattooSrc, useCustomTattoos, useFavorites } from '~/lib/tattoos';

/** The app's Tattoos tab: the flash library, photo to stencil and the artist's own designs. */
export function Tattoos() {
  const catalog = useMemo(() => getTattooCatalog(), []);
  const favorites = useFavorites();
  const mine = useCustomTattoos();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TattooCategory>('All');
  const [toast, showToast] = useToast();
  const navigate = useNavigate();
  const upload = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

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

  return (
    <div className="studio-home">
      <header className="tattoo-head">
        <p className="label peach-label">Tattoo studio</p>
        <h1 className="title">Stencils & flash</h1>
        <p className="small muted">
          {catalog.length} hand-picked flash designs, true size in cm, ready for stencil paper. Temporary tattoos too.
        </p>
      </header>

      <div className="tattoo-tools">
        <Link to="/tattoo/stencil" className="tattoo-tool peach">
          <span className="tattoo-tool-icon">
            <WandSparkles size={24} />
          </span>
          <b>Photo to stencil</b>
          <span className="caption">Any photo into clean lines</span>
        </Link>
        <button type="button" className="tattoo-tool mint" onClick={() => upload.current?.click()}>
          <span className="tattoo-tool-icon">
            <Upload size={24} />
          </span>
          <b>Your artwork</b>
          <span className="caption">Print your own line art</span>
        </button>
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
        {visible.length} {visible.length === 1 ? 'design' : 'designs'}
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
              initial={reduce || index > 17 ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE, delay: Math.min(index, 17) * 0.025 }}>
              <Link to={`/tattoo/${item.id}`} className="flash-tile" aria-label={item.name}>
                {favorites.includes(item.id) ? <Heart size={15} className="flash-heart" fill="currentColor" /> : null}
                <img src={tattooSrc(item)} alt="" loading="lazy" />
                <span className="caption">{item.name}</span>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
      {toast}
    </div>
  );
}
