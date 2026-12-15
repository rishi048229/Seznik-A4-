import { useState } from 'react';
import { Check, CircleCheck, MessageCircle, Minus, Package, Plus, ShoppingBag } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';

import { findOption, findProduct, FREE_DELIVERY_FROM, rupees, STORE_PRODUCTS, type StoreProduct } from '@/constants/store';
import { Group, PageHead, Segmented, useToast } from '~/components/ui';
import { addToCart, CART_MAX_QTY } from '~/lib/cart';
import { StoreArt } from '~/pages/store/StoreArt';
import { CartLink, PriceLine, ProductBadge, ProductCard } from '~/pages/store/StoreUi';

import './store.css';

export function Product() {
  const { id } = useParams();
  const product = findProduct(id);
  if (!product) {
    return (
      <>
        <PageHead title="Shop from us" back="/store" />
        <div className="card empty">
          <Package size={34} />
          <p>
            <b>Not in the shop</b>
            <br />
            This item is no longer sold. Have a look at the rest of the shop.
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
  const navigate = useNavigate();
  const [optionId, setOptionId] = useState(product.options[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [toast, setToast] = useToast();

  const option = findOption(product, optionId);
  const related = STORE_PRODUCTS.filter((item) => item.id !== product.id && item.category === product.category).slice(0, 3);

  function add(goToCart: boolean) {
    addToCart(product.id, option.id, qty);
    if (goToCart) {
      navigate('/cart');
    } else {
      setAdded(true);
      setToast('Added to the cart');
    }
  }

  return (
    <>
      <PageHead title={product.name} caption={product.tagline} back="/store" right={<CartLink />} />

      <div className="product-layout">
        <div className="product-hero fade-in">
          <StoreArt kind={product.art} size={300} />
          {product.badge ? (
            <span className="badge-spot">
              <ProductBadge label={product.badge} />
            </span>
          ) : null}
        </div>

        <div className="product-side fade-in">
          <div style={{ display: 'grid', gap: 4 }}>
            <PriceLine option={option} big />
            <span className="caption">Inclusive of GST · Free delivery over {rupees(FREE_DELIVERY_FROM)}</span>
          </div>

          <Group>
            {product.options.length > 1 ? (
              <Segmented
                label="Pack"
                value={option.id}
                options={product.options.map((item) => ({ value: item.id, label: `${item.label} · ${rupees(item.price)}` }))}
                onChange={(value) => {
                  setOptionId(value);
                  setAdded(false);
                }}
              />
            ) : (
              <div className="field">
                <span>Pack</span>
                <b className="small">{option.label}</b>
              </div>
            )}
            <div className="field">
              <span>Quantity</span>
              <div className="qty">
                <button
                  type="button"
                  aria-label="One fewer"
                  disabled={qty <= 1}
                  onClick={() => {
                    setQty(qty - 1);
                    setAdded(false);
                  }}>
                  <Minus size={16} />
                </button>
                <b aria-live="polite">{qty}</b>
                <button
                  type="button"
                  aria-label="One more"
                  disabled={qty >= CART_MAX_QTY}
                  onClick={() => {
                    setQty(qty + 1);
                    setAdded(false);
                  }}>
                  <Plus size={16} />
                </button>
                {qty > 1 ? (
                  <span className="caption">
                    {qty} × {rupees(option.price)} = {rupees(qty * option.price)}
                  </span>
                ) : null}
              </div>
            </div>
            <div className="btn-pair">
              <button type="button" className="btn btn-ghost" onClick={() => add(false)}>
                {added ? <Check size={18} /> : <ShoppingBag size={18} />} {added ? 'Added' : 'Add to cart'}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => add(true)}>
                <MessageCircle size={18} /> Buy now
              </button>
            </div>
          </Group>

          <Group title="Why you'll like it">
            <div className="points">
              {product.points.map((point) => (
                <div key={point}>
                  <CircleCheck size={20} />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </Group>

          <div className="how">
            <MessageCircle size={22} />
            <span>Your order goes to us on WhatsApp. We confirm stock, share a UPI link or arrange cash on delivery, and send tracking there.</span>
          </div>
        </div>
      </div>

      {related.length ? (
        <section className="section">
          <div className="section-head">
            <h2 className="subheading">More like this</h2>
          </div>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} onAdded={setToast} />
            ))}
          </div>
        </section>
      ) : null}
      {toast}
    </>
  );
}
