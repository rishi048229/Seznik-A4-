import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { type Href, router } from 'expo-router';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { openBrowserAsync, WebBrowserPresentationStyle } from 'expo-web-browser';

import { Alert } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Field } from '@/components/bill-fields';
import { EmptyState } from '@/components/empty-state';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { StoreArt } from '@/components/store-art';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { FREE_DELIVERY_FROM, ORDERS_ON_WHATSAPP, rupees, STORE_EMAIL, STORE_WHATSAPP } from '@/constants/store';
import { websiteUrl } from '@/lib/sync/config';
import { Brand, Colors, Spacing, themedStyles } from '@/constants/theme';
import {
  CART_MAX_QTY,
  clearCartAfterOrder,
  type DeliveryDetails,
  orderMessage,
  priceCart,
  setDelivery,
  setQty,
  useCart,
} from '@/lib/storage/cart';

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

/** How an order is sent: WhatsApp when the shop number is set, else email, else the website's shop. */
const orderChannel: 'whatsapp' | 'email' | 'website' | null = ORDERS_ON_WHATSAPP
  ? 'whatsapp'
  : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(STORE_EMAIL)
    ? 'email'
    : websiteUrl()
      ? 'website'
      : null;

function newOrderId() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `A4-${String(now.getFullYear()).slice(2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
}

export default function CartScreen() {
  const state = useCart();
  const cart = priceCart(state.lines);
  const delivery = state.delivery;
  const [errors, setErrors] = useState<Errors>({});

  const set = (key: keyof DeliveryDetails) => (value: string) => {
    setDelivery({ ...delivery, [key]: value });
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function placeOrder() {
    const found = validate(delivery);
    setErrors(found);
    if (Object.keys(found).length) {
      Alert.alert('Delivery details', 'Fill in the highlighted fields so we can ship your order.');
      return;
    }
    const orderId = newOrderId();
    const text = orderMessage(cart, delivery, orderId);
    if (orderChannel === 'website') {
      const site = websiteUrl();
      if (site) await openBrowserAsync(`${site}/store`, { presentationStyle: WebBrowserPresentationStyle.AUTOMATIC }).catch(() => undefined);
      return;
    }
    const url =
      orderChannel === 'whatsapp'
        ? `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(text)}`
        : `mailto:${STORE_EMAIL}?subject=${encodeURIComponent(`Order ${orderId}`)}&body=${encodeURIComponent(text)}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        orderChannel === 'whatsapp' ? 'WhatsApp not found' : 'No email app',
        orderChannel === 'whatsapp' ? 'Install WhatsApp to place the order.' : `Email the items in your cart to ${STORE_EMAIL}.`
      );
      return;
    }
    const summary = cart.lines.map((line) => `${line.product.name} × ${line.qty}`).join(', ');
    // Ask after WhatsApp opens: the cart is only emptied once they say it was sent.
    setTimeout(() => {
      Alert.alert('Did you send the order?', `We reply ${orderChannel === 'whatsapp' ? 'on WhatsApp' : 'by email'} to confirm stock, payment and delivery.`, [
        { text: 'Not yet', style: 'cancel' },
        {
          text: 'Yes, sent',
          onPress: () => {
            clearCartAfterOrder({ id: orderId, at: Date.now(), summary, total: cart.total, items: cart.count });
            router.back();
          },
        },
      ]);
    }, 600);
  }

  if (cart.lines.length === 0) {
    return (
      <Screen title="Your cart" eyebrow="Shop from us" tabBar={false}>
        <EmptyState icon="bag-handle" title="Your cart is empty" message="A4 paper, billing rolls and printers, delivered. Add something to get started." />
        <PrimaryButton label="Browse the shop" icon="storefront" onPress={() => (router.canGoBack() ? router.back() : router.replace('/store' as Href))} />
        <PastOrders orders={state.orders} />
      </Screen>
    );
  }

  const toFree = FREE_DELIVERY_FROM - cart.subtotal;
  const footer =
    orderChannel === 'whatsapp' ? (
      <PrimaryButton label={`Order on WhatsApp · ${rupees(cart.total)}`} icon="logo-whatsapp" onPress={() => void placeOrder()} />
    ) : orderChannel === 'email' ? (
      <PrimaryButton label={`Order by email · ${rupees(cart.total)}`} icon="mail" onPress={() => void placeOrder()} />
    ) : orderChannel === 'website' ? (
      <PrimaryButton label="Order on the website" icon="globe" onPress={() => void placeOrder()} />
    ) : (
      <PrimaryButton label="Ordering opens soon" icon="time" disabled onPress={() => undefined} />
    );

  return (
    <Screen title="Your cart" eyebrow="Shop from us" subtitle={`${cart.count} ${cart.count === 1 ? 'item' : 'items'}`} tabBar={false} footer={footer}>
      <View style={controlStyles.card}>
        {cart.lines.map((line, index) => (
          <Animated.View
            key={`${line.productId}-${line.optionId}`}
            entering={FadeIn.duration(Motion.enterMs)}
            layout={LinearTransition.duration(Motion.enterMs)}
            style={[styles.line, index > 0 && styles.lineBorder]}>
            <AnimatedPressable accessibilityLabel={line.product.name} onPress={() => router.push(`/store/${line.productId}` as Href)}>
              <StoreArt kind={line.product.art} size={64} />
            </AnimatedPressable>
            <View style={styles.flex}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {line.product.name}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {line.option.label} · {rupees(line.option.price)}
              </ThemedText>
              <View style={styles.qtyRow}>
                <QtyButton
                  icon={line.qty === 1 ? 'trash' : 'remove'}
                  label={line.qty === 1 ? `Remove ${line.product.name}` : 'One fewer'}
                  onPress={() => setQty(line.productId, line.optionId, line.qty - 1)}
                />
                <ThemedText type="smallBold" style={styles.qty}>
                  {line.qty}
                </ThemedText>
                <QtyButton
                  icon="add"
                  label="One more"
                  disabled={line.qty >= CART_MAX_QTY}
                  onPress={() => setQty(line.productId, line.optionId, line.qty + 1)}
                />
              </View>
            </View>
            <ThemedText type="smallBold">{rupees(line.total)}</ThemedText>
          </Animated.View>
        ))}
      </View>

      <View style={[controlStyles.card, styles.summary]}>
        <Row label="Items" value={rupees(cart.subtotal)} />
        {cart.savings ? <Row label="You save" value={`− ${rupees(cart.savings)}`} green /> : null}
        <Row label="Delivery" value={cart.delivery ? rupees(cart.delivery) : 'Free'} green={!cart.delivery} />
        {toFree > 0 ? (
          <View style={styles.nudge}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(100, (cart.subtotal / FREE_DELIVERY_FROM) * 100)}%` }]} />
            </View>
            <ThemedText type="caption" themeColor="textSecondary">
              Add {rupees(toFree)} more for free delivery
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.totalLine} />
        <Row label="Total" value={rupees(cart.total)} bold />
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Deliver to</ThemedText>
        <Field label="Full name" value={delivery.name} onChangeText={set('name')} kind="name" required error={errors.name} />
        <Field label="Mobile number" value={delivery.phone} onChangeText={set('phone')} kind="phone" required error={errors.phone} />
        <Field
          label="Address"
          value={delivery.address}
          onChangeText={set('address')}
          multiline
          placeholder="House no., street, area, landmark"
          error={errors.address}
        />
        <View style={styles.pair}>
          <View style={styles.flex}>
            <Field label="City" value={delivery.city} onChangeText={set('city')} kind="name" required error={errors.city} />
          </View>
          <View style={styles.flex}>
            <Field label="PIN code" value={delivery.pincode} onChangeText={set('pincode')} kind="pincode" required error={errors.pincode} />
          </View>
        </View>
        <SettingGroup title="Pay by" note={ORDERS_ON_WHATSAPP ? 'No payment in the app. We confirm on WhatsApp first.' : 'No payment in the app. We confirm the order with you first.'}>
          <Segmented
            options={[
              { value: 'upi', label: 'UPI', hint: ORDERS_ON_WHATSAPP ? 'Link on WhatsApp' : 'We send a link', icon: 'qr-code' },
              { value: 'cod', label: 'Cash', hint: 'On delivery', icon: 'cash' },
            ]}
            value={delivery.payment}
            onChange={(payment) => setDelivery({ ...delivery, payment })}
          />
        </SettingGroup>
        <Field label="Note (optional)" value={delivery.note} onChangeText={set('note')} placeholder="Delivery time, GST number for the bill…" />
        <ThemedText type="caption" themeColor="textSecondary">
          Saved on this phone for your next order.
        </ThemedText>
      </View>

      <PastOrders orders={state.orders} />
    </Screen>
  );
}

function QtyButton({ icon, label, onPress, disabled }: { icon: 'add' | 'remove' | 'trash'; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <AnimatedPressable accessibilityLabel={label} disabled={disabled} hitSlop={6} onPress={onPress} style={[styles.qtyButton, disabled && styles.dim]}>
      <AppIcon name={icon} size={16} color={icon === 'trash' ? Colors.light.danger : Colors.light.text} />
    </AnimatedPressable>
  );
}

function Row({ label, value, bold, green }: { label: string; value: string; bold?: boolean; green?: boolean }) {
  return (
    <View style={styles.row}>
      <ThemedText type={bold ? 'subheading' : 'small'} themeColor={bold ? undefined : 'textSecondary'}>
        {label}
      </ThemedText>
      <ThemedText type={bold ? 'subheading' : 'smallBold'} style={green ? styles.green : undefined}>
        {value}
      </ThemedText>
    </View>
  );
}

function PastOrders({ orders }: { orders: ReturnType<typeof useCart>['orders'] }) {
  if (!orders.length) return null;
  return (
    <View style={styles.past}>
      <ThemedText type="smallBold">Your past orders</ThemedText>
      {orders.slice(0, 5).map((order) => (
        <View key={order.id} style={styles.pastRow}>
          <AppIcon name="receipt" size={18} color={Colors.light.textSecondary} />
          <View style={styles.flex}>
            <ThemedText type="caption" numberOfLines={1}>
              {order.summary}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {order.id} · {new Date(order.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {rupees(order.total)}
            </ThemedText>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  flex: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 2 },
  lineBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Brand.grey300, paddingTop: Spacing.two + 4 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: 6 },
  qty: { minWidth: 18, textAlign: 'center' },
  qtyButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Brand.grey300,
    backgroundColor: Colors.light.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dim: { opacity: 0.4 },
  summary: { gap: Spacing.two },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  green: { color: Colors.light.primaryDark },
  nudge: { gap: 4 },
  track: { height: 6, borderRadius: 3, backgroundColor: Brand.grey200, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3, backgroundColor: Brand.green },
  totalLine: { height: StyleSheet.hairlineWidth, backgroundColor: Brand.grey300 },
  pair: { flexDirection: 'row', gap: Spacing.two },
  past: { gap: Spacing.two, paddingHorizontal: Spacing.one },
  pastRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
})
);
