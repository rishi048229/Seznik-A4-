import { useState } from 'react';
import { Link, useParams } from 'react-router';

import { findOption, findProduct, PRICE_NOTE, printerNote, relatedProducts, rupees, sitePage, type StoreProduct } from '@/constants/store';
import { ArrowUpRight, Check, Package } from '~/components/icons/glyph';
import { PageHead } from '~/components/ui';
import { shopPhoto } from '~/pages/store/photos';
import { Reminder } from '~/pages/store/Reminder';
import { ProductCard } from '~/pages/store/StoreUi';

import './store.css';

export function Product() {
  const product = findProduct(useParams().id);
  if (!product) {
    return (
      <>
        <PageHead title="Seznik Shop" back="/store" />
        <div className="card empty">
          <Package size={34} />
          <p>
            <b>Not in the shop</b>
            <br />
            This item is no longer listed. Have a look at everything else.
          </p>
          <Link to="/store" className="btn btn-primary">
            Browse the shop
          </Link>
        </div>
      </>
    );
  }
  return <ProductView key={product.id} product={product} />;
}

function ProductView({ product }: { product: StoreProduct }) {
  const [optionId, setOptionId] = useState<string>();
  const option = findOption(product, optionId);
  const page = sitePage(option);
  const note = printerNote(product);
  const reminds = product.id === 'a4-rolls' ? 'rolls' : product.id === 'a4-sheets' ? 'sheets' : null;
  return (
    <>
      <PageHead title={product.name} caption={product.tagline} back="/store" />
      <div className="shop-product">
        <div className="shop-stage">
          <img key={option.image} src={shopPhoto(option.image)} alt={`${product.name}, ${option.label}`} width={520} height={520} />
        </div>
        <div className="shop-side">
          <div>
            <b className="shop-price">{option.price ? rupees(option.price) : 'See the price on Amazon'}</b>
            <p className="caption">{PRICE_NOTE}</p>
          </div>
          {product.options.length > 1 ? (
            <div className="shop-options" role="group" aria-label="Choices">
              {product.options.map((item) => (
                <button key={item.id} type="button" aria-pressed={item.id === option.id} onClick={() => setOptionId(item.id)}>
                  <img src={shopPhoto(item.image)} alt="" width={40} height={40} /> {item.label}
                </button>
              ))}
            </div>
          ) : null}
          <a className="btn btn-primary btn-lg" href={option.amazon} target="_blank" rel="noreferrer">
            Buy on Amazon <ArrowUpRight size={18} />
          </a>
          {note ? <p className="shop-note">{note}</p> : null}
          <ul className="shop-points">
            {product.points.map((point) => (
              <li key={point}>
                <Check size={17} /> {point}
              </li>
            ))}
          </ul>
          {page ? (
            <a className="shop-more" href={page} target="_blank" rel="noreferrer">
              More details on seznik.in <ArrowUpRight size={15} />
            </a>
          ) : null}
        </div>
      </div>
      {reminds ? <Reminder start={reminds} /> : null}
      <h2 className="shop-h2">Goes well with it</h2>
      <div className="shop-grid">
        {relatedProducts(product).map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </div>
    </>
  );
}
