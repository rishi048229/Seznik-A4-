import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { findProduct, PRICE_NOTE, priceLabel, STORE_CATEGORIES, STORE_PRODUCTS, storeCategory, suggestProducts } from '@/constants/store';
import { ArrowRight } from '~/components/icons/glyph';
import { PageHead } from '~/components/ui';
import { shopPhoto } from '~/pages/store/photos';
import { Reminder } from '~/pages/store/Reminder';
import { ProductCard } from '~/pages/store/StoreUi';

import './store.css';

const SLIDES = [
  { id: 'a4-lite', title: 'A4 prints, no ink', text: 'The slim printer the Workspace is made for.' },
  { id: 'a4-rolls', title: 'Keep a spare roll', text: 'A4 rolls for your printer, two in a pack.' },
  { id: 'a4-sheets', title: '200 sheets ready', text: 'Joined A4 sheets for longer print runs.' },
  { id: 'minix', title: 'Small prints, big fun', text: 'Notes, photos and stickers from your pocket.' },
];

function Hero() {
  const [at, setAt] = useState(0);
  const [moves, setMoves] = useState(0);
  const still = moves >= SLIDES.length * 2;
  // Goes round twice, then rests. Nothing moves for people who asked for less motion.
  useEffect(() => {
    if (still || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => {
      setAt((value) => (value + 1) % SLIDES.length);
      setMoves((value) => value + 1);
    }, 4200);
    return () => window.clearTimeout(id);
  }, [moves, still]);
  const slide = SLIDES[at];
  const product = findProduct(slide.id)!;
  return (
    <section className="shop-hero" aria-label="From the shop">
      <div className="shop-hero-words" key={`w${slide.id}`}>
        <h2>{slide.title}</h2>
        <p>{slide.text}</p>
        <Link to={`/store/${product.id}`} className="shop-hero-btn">
          {product.name} · {priceLabel(product)} <ArrowRight size={16} />
        </Link>
      </div>
      <div className="shop-hero-plate">
        <img key={slide.id} src={shopPhoto(product.options[0].image)} alt={product.name} width={520} height={520} />
      </div>
      <div className="shop-dots">
        {SLIDES.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-label={`Show ${item.title}`}
            aria-current={index === at}
            onClick={() => {
              setMoves(SLIDES.length * 2);
              setAt(index);
            }}
          />
        ))}
      </div>
    </section>
  );
}

/** /store, or /store?cat=rolls to open on one shelf. */
export function Store() {
  const [params, setParams] = useSearchParams();
  const category = storeCategory(params.get('cat'));
  const visible = STORE_PRODUCTS.filter((item) => category === 'all' || item.category === category);
  return (
    <>
      <PageHead title="Seznik Shop" caption="Printers and paper by Seznik. Pick it here, pay on Amazon, and Amazon brings it to you." />
      <div className="shop-top">
        <Hero />
        <Reminder />
      </div>
      <h2 className="shop-h2">Suggested for you</h2>
      <div className="shop-grid">
        {suggestProducts({ paper: null, connected: false }).map(({ product, why }) => (
          <ProductCard key={product.id} product={product} why={why} />
        ))}
      </div>
      <h2 className="shop-h2">Everything in the shop</h2>
      <div className="shop-tabs" role="group" aria-label="Shelves">
        {STORE_CATEGORIES.map((item) => (
          <button key={item.key} type="button" aria-pressed={category === item.key} onClick={() => setParams({ cat: item.key }, { replace: true, preventScrollReset: true })}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="shop-grid is-flow" key={category}>
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
      <p className="caption">{PRICE_NOTE}</p>
    </>
  );
}
