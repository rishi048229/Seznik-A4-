import { useState, type ReactNode } from 'react';
import { MessageCircle, Minus, Plus, Receipt, ShoppingBag, Store as StoreIcon, Trash2 } from 'lucide-react';
import { Link } from 'react-router';

import { FREE_DELIVERY_FROM, rupees } from '@/constants/store';
import { Group, PageHead, Segmented, TextField } from '~/components/ui';
import {
  CART_MAX_QTY,
  clearCartAfterOrder,
  orderMessage,
  priceCart,
  setDelivery,
  setQty,
  useCart,
  whatsappUrl,
  type DeliveryDetails,
  type PastOrder,
} from '~/lib/cart';
import { StoreArt } from '~/pages/store/StoreArt';

import './store.css';

type Errors = Partial<Record<keyof DeliveryDetails, string>>;

function validate(d: DeliveryDetails): Errors {
  const errors: Errors = {};
  if (!d.name.trim()) errors.name = 'Who should we deliver to?';
  if (d.phone.replace(/\D/g, '').slice(-10).length !== 10) errors.phone = 'Enter a 10-digit mobile number.';
  if (d.address.trim().length < 8) errors.address = 'House, street and area, so the courier can find you.';
  if (!d.city.trim()) errors.city = 'Enter your city.';
  if (!/^\d{6}$/.test(d.pincode.trim())) errors.pincode = 'Enter the 6-digit PIN code.';
  return errors;
}

function newOrderId() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `A4-${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

export function Cart() {
  const state = useCart();
  const cart = priceCart(state.lines);
  const delivery = state.delivery;
  const [errors, setErrors] = useState<Errors>({});
  /** The order sent to WhatsApp, waiting for "Yes, sent" before the cart is emptied. */
  const [pending, setPending] = useState<PastOrder | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);

  const set = (key: keyof DeliveryDetails) => (value: string) => {
    setDelivery({ ...delivery, [key]: value });
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  function placeOrder() {
    const found = validate(delivery);
    setErrors(found);
    if (Object.keys(found).length) return;
    const orderId = newOrderId();
    window.open(whatsappUrl(orderMessage(cart, delivery, orderId)), '_blank', 'noopener');
    const summary = cart.lines.map((line) => `${line.product.name} × ${line.qty}`).join(', ');
    setPending({ id: orderId, at: Date.now(), summary, total: cart.total, items: cart.count });
  }

  function confirmSent() {
    if (!pending) return;
    clearCartAfterOrder(pending);
    setPlaced(pending.id);
    setPending(null);
  }

  if (cart.lines.length === 0) {
    return (
      <>
        <PageHead title="Your cart" back="/store" />
        <div className="cart-col" style={{ maxWidth: 640 }}>
          <div className="card empty">
            <ShoppingBag size={34} />
            {placed ? (
              <p>
                <b>Order {placed} sent</b>
                <br />
                We reply on WhatsApp to confirm stock, payment and delivery.
              </p>
            ) : (
              <p>
                <b>Your cart is empty</b>
                <br />
                A4 paper, billing rolls and printers, delivered. Add something to get started.
              </p>
            )}
            <Link to="/store" className="btn btn-primary">
              <StoreIcon size={18} /> Browse the shop
            </Link>
          </div>
          <PastOrders orders={state.orders} />
        </div>
      </>
    );
  }

  const toFree = FREE_DELIVERY_FROM - cart.subtotal;
  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <>
      <PageHead title="Your cart" caption={`${cart.count} ${cart.count === 1 ? 'item' : 'items'}`} back="/store" />
      <div className="cart-layout">
        <div className="cart-col">
          <section className="card" style={{ padding: '4px 18px' }}>
            {cart.lines.map((line) => (
              <div key={`${line.productId}-${line.optionId}`} className="cart-line">
                <Link to={`/store/${line.productId}`} aria-label={line.product.name}>
                  <StoreArt kind={line.product.art} size={64} />
                </Link>
                <div className="grow">
                  <span className="name">{line.product.name}</span>
                  <span className="caption">
                    {line.option.label} · {rupees(line.option.price)}
                  </span>
                  <div className="qty" style={{ marginTop: 6 }}>
                    <button
                      type="button"
                      className={line.qty === 1 ? 'danger' : undefined}
                      aria-label={line.qty === 1 ? `Remove ${line.product.name}` : 'One fewer'}
                      onClick={() => setQty(line.productId, line.optionId, line.qty - 1)}>
                      {line.qty === 1 ? <Trash2 size={15} /> : <Minus size={15} />}
                    </button>
                    <b>{line.qty}</b>
                    <button
                      type="button"
                      aria-label="One more"
                      disabled={line.qty >= CART_MAX_QTY}
                      onClick={() => setQty(line.productId, line.optionId, line.qty + 1)}>
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
                <b>{rupees(line.total)}</b>
              </div>
            ))}
          </section>

          <Group title="Deliver to">
            <FieldWithError error={errors.name}>
              <TextField label="Full name" value={delivery.name} onChange={set('name')} />
            </FieldWithError>
            <FieldWithError error={errors.phone}>
              <TextField label="Mobile number" type="tel" value={delivery.phone} onChange={set('phone')} />
            </FieldWithError>
            <FieldWithError error={errors.address}>
              <TextField label="Address" value={delivery.address} onChange={set('address')} placeholder="House no., street, area, landmark" multiline rows={3} />
            </FieldWithError>
            <div className="row">
              <FieldWithError error={errors.city}>
                <TextField label="City" value={delivery.city} onChange={set('city')} />
              </FieldWithError>
              <FieldWithError error={errors.pincode}>
                <TextField label="PIN code" value={delivery.pincode} onChange={(value) => set('pincode')(value.replace(/\D/g, '').slice(0, 6))} />
              </FieldWithError>
            </div>
            <div>
              <Segmented
                label="Pay by"
                value={delivery.payment}
                options={[
                  { value: 'upi', label: 'UPI · link on WhatsApp' },
                  { value: 'cod', label: 'Cash on delivery' },
                ]}
                onChange={(payment) => setDelivery({ ...delivery, payment })}
              />
              <p className="caption" style={{ marginTop: 6 }}>
                No payment on this site. We confirm on WhatsApp first.
              </p>
            </div>
            <TextField label="Note" hint="optional" value={delivery.note} onChange={set('note')} placeholder="Delivery time, GST number for the bill…" />
            <p className="caption">Saved in this browser for your next order.</p>
          </Group>
        </div>

        <div className="cart-col" style={{ position: 'sticky', top: 'calc(var(--header-h) + 20px)' }}>
          <section className="card group">
            <div className="sum-row">
              <span>Items</span>
              <b>{rupees(cart.subtotal)}</b>
            </div>
            {cart.savings ? (
              <div className="sum-row">
                <span>You save</span>
                <b className="green">− {rupees(cart.savings)}</b>
              </div>
            ) : null}
            <div className="sum-row">
              <span>Delivery</span>
              <b className={cart.delivery ? undefined : 'green'}>{cart.delivery ? rupees(cart.delivery) : 'Free'}</b>
            </div>
            {toFree > 0 ? (
              <div style={{ display: 'grid', gap: 6 }}>
                <div className="track">
                  <div style={{ width: `${Math.min(100, (cart.subtotal / FREE_DELIVERY_FROM) * 100)}%` }} />
                </div>
                <span className="caption">Add {rupees(toFree)} more for free delivery</span>
              </div>
            ) : (
              <span className="caption">Free delivery unlocked</span>
            )}
            <div className="sum-rule" />
            <div className="sum-row total">
              <span>Total</span>
              <span>{rupees(cart.total)}</span>
            </div>

            {pending ? (
              <div className="notice" style={{ display: 'grid', gap: 10 }}>
                <span>
                  <b>Did you send the order?</b> We reply on WhatsApp to confirm stock, payment and delivery.
                </span>
                <div className="btn-pair">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPending(null)}>
                    Not yet
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={confirmSent}>
                    Yes, sent
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn-primary btn-block" onClick={placeOrder}>
                <MessageCircle size={18} /> Order on WhatsApp · {rupees(cart.total)}
              </button>
            )}
            {hasErrors ? <span className="field-error">Check the delivery details marked in red so we can ship your order.</span> : null}
          </section>
          <PastOrders orders={state.orders} />
        </div>
      </div>
    </>
  );
}

function FieldWithError({ error, children }: { error?: string; children: ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      {children}
      {error ? <span className="field-error">{error}</span> : null}
    </div>
  );
}

function PastOrders({ orders }: { orders: PastOrder[] }) {
  if (!orders.length) return null;
  return (
    <Group title="Your past orders">
      <div>
        {orders.slice(0, 5).map((order) => (
          <div key={`${order.id}-${order.at}`} className="past-row">
            <Receipt size={18} />
            <div className="grow">
              <span className="summary">{order.summary}</span>
              <span className="caption">
                {order.id} · {new Date(order.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {rupees(order.total)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </Group>
  );
}
