import { Link } from 'react-router';

import { priceLabel, type StoreProduct } from '@/constants/store';
import { shopPhoto } from '~/pages/store/photos';

export function ProductCard({ product, why }: { product: StoreProduct; why?: string }) {
  const choices = product.options.length;
  return (
    <Link to={`/store/${product.id}`} className="shop-card">
      <span className="shop-card-photo">
        <img src={shopPhoto(product.options[0].image)} alt="" width={520} height={520} loading="lazy" decoding="async" />
        {product.badge ? <em>{product.badge}</em> : null}
      </span>
      <span className="shop-card-words">
        <b>{product.name}</b>
        <small>{why ?? (choices > 1 ? `${choices} choices` : product.options[0].label)}</small>
        <strong>{priceLabel(product)}</strong>
      </span>
    </Link>
  );
}
