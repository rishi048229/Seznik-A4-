import { ArrowRight, Box, Disc, FileText, LayoutGrid, MessageCircle, Package, Printer, ShieldCheck, ShoppingBag, Truck, type LucideIcon } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';

import { FREE_DELIVERY_FROM, rupees, STORE_CATEGORIES, STORE_PRODUCTS, type StoreCategory } from '@/constants/store';
import { PageHead, useToast } from '~/components/ui';
import { priceCart, useCart } from '~/lib/cart';
import { CartLink, ProductCard } from '~/pages/store/StoreUi';

import './store.css';

type CategoryKey = 'all' | StoreCategory;

const CATEGORY_ICONS: Record<CategoryKey, LucideIcon> = {
  all: LayoutGrid,
  paper: FileText,
  rolls: Disc,
  printers: Printer,
  extras: Box,
};

/** /store, or /store?cat=paper|rolls|printers|extras to open on one category. */
export function Store() {
  const [params, setParams] = useSearchParams();
  const cat = params.get('cat');
  const category: CategoryKey = STORE_CATEGORIES.some((item) => item.key === cat) ? (cat as CategoryKey) : 'all';
  const cart = priceCart(useCart().lines);
  const [toast, setToast] = useToast();

  const visible = STORE_PRODUCTS.filter((item) => category === 'all' || item.category === category);

  function choose(key: CategoryKey) {
    setParams(key === 'all' ? {} : { cat: key }, { replace: true });
  }

  return (
    <>
      <PageHead title="Shop from us" caption="Paper, rolls and printers delivered to you. Order on WhatsApp." right={<CartLink />} />

      <section className="store-promo fade-in">
        <div className="grow">
          <h2 className="subheading">Never run out of paper</h2>
          <p className="small">Free delivery over {rupees(FREE_DELIVERY_FROM)}. Pay by UPI or cash on delivery.</p>
        </div>
        <Package size={44} />
      </section>

      <div className="store-chips" role="group" aria-label="Categories">
        {STORE_CATEGORIES.map((item) => {
          const Icon = CATEGORY_ICONS[item.key];
          return (
            <button key={item.key} type="button" className="store-chip" aria-pressed={category === item.key} onClick={() => choose(item.key)}>
              <Icon size={16} /> {item.label}
            </button>
          );
        })}
      </div>

      <div key={category} className="product-grid fade-in">
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} onAdded={setToast} />
        ))}
      </div>

      <div className="trust">
        <div>
          <MessageCircle size={18} /> Order and track on WhatsApp
        </div>
        <div>
          <ShieldCheck size={18} /> Genuine Seznik supplies
        </div>
        <div>
          <Truck size={18} /> Delivered across India
        </div>
      </div>

      {cart.count ? (
        <Link to="/cart" className="cart-bar fade-in" aria-label="View cart">
          <span className="bubble">
            <ShoppingBag size={20} />
          </span>
          <span className="grow">
            <b>
              {cart.count} {cart.count === 1 ? 'item' : 'items'} · {rupees(cart.total)}
            </b>
            <small>
              {cart.subtotal >= FREE_DELIVERY_FROM ? 'Free delivery unlocked' : `Add ${rupees(FREE_DELIVERY_FROM - cart.subtotal)} more for free delivery`}
            </small>
          </span>
          <b>View cart</b>
          <ArrowRight size={18} />
        </Link>
      ) : null}
      {toast}
    </>
  );
}
