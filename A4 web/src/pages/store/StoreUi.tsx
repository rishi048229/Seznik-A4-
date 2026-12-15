import { Plus, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router';

import { percentOff, rupees, type StoreOption, type StoreProduct } from '@/constants/store';
import { addToCart, priceCart, useCart } from '~/lib/cart';
import { StoreArt } from '~/pages/store/StoreArt';

import './store.css';

/** Price, struck MRP and % off on one line. */
export function PriceLine({ option, big }: { option: StoreOption; big?: boolean }) {
  const off = percentOff(option);
  return (
    <div className={big ? 'price-line big' : 'price-line'}>
      <span className="price">{rupees(option.price)}</span>
      {off ? (
        <>
          <span className="mrp">{rupees(option.mrp ?? 0)}</span>
          <span className="off">{off}% off</span>
        </>
      ) : null}
    </div>
  );
}

export function ProductBadge({ label }: { label: string }) {
  return <span className={label === 'New' ? 'product-badge new' : 'product-badge'}>{label}</span>;
}

/** A product in the catalogue grid; the + adds the default pack straight to the cart. */
export function ProductCard({ product, onAdded }: { product: StoreProduct; onAdded?: (message: string) => void }) {
  const option = product.options[0];
  return (
    <div className="product-card">
      {/* The whole card opens the product; the + button sits above this link. */}
      <Link to={`/store/${product.id}`} className="stretched" aria-label={`${product.name}, ${rupees(option.price)}`} />
      <div className="art">
        <StoreArt kind={product.art} size={120} />
      </div>
      {product.badge ? (
        <span className="badge-spot">
          <ProductBadge label={product.badge} />
        </span>
      ) : null}
      <span className="name">{product.name}</span>
      <span className="caption">{product.options.length > 1 ? `From ${option.label}` : option.label}</span>
      <div className="foot">
        <div className="grow">
          <PriceLine option={option} />
        </div>
        <button
          type="button"
          className="add-round add"
          aria-label={`Add ${product.name} to cart`}
          onClick={() => {
            addToCart(product.id, option.id);
            onAdded?.(`Added ${product.name} to the cart`);
          }}>
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

/** The bag icon with a count, for page headers. */
export function CartLink() {
  const count = priceCart(useCart().lines).count;
  return (
    <Link to="/cart" className="icon-btn cart-link" aria-label={count ? `Cart, ${count} items` : 'Cart'}>
      <ShoppingBag size={22} />
      {count ? <span className="count">{count > 99 ? '99+' : count}</span> : null}
    </Link>
  );
}
