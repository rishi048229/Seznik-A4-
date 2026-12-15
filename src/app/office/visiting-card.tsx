import { Alert } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Field } from '@/components/bill-fields';
import { SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { Motion } from '@/constants/motion';
import { isValidUpiId } from '@/lib/bills/gst';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import { cardLayoutHasQr, visitingCardsHtml, type VisitingCardInput } from '@/lib/printables/office';
import { CARD_OPTIONS } from '@/lib/printables/template-options';

const KEY = 'a4.visiting-card.v1';

const EMPTY: VisitingCardInput = {
  name: '',
  title: '',
  business: '',
  phone: '',
  email: '',
  address: '',
  website: '',
  upiId: '',
  showQr: false,
  layout: 'classic',
};

type TextKey = Exclude<keyof VisitingCardInput, 'showQr' | 'layout'>;

export default function VisitingCardScreen() {
  const [card, setCard] = useState<VisitingCardInput>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    void Promise.all([AsyncStorage.getItem(KEY).catch(() => null), loadBusiness()])
      .then(([raw, business]) => {
        if (!alive) return;
        if (raw) {
          setCard({ ...EMPTY, ...(JSON.parse(raw) as Partial<VisitingCardInput>) });
        } else {
          setCard((current) => ({
            ...current,
            business: business.name,
            phone: business.phone,
            email: business.email,
            address: business.address.replaceAll('\n', ', '),
            upiId: business.upiId,
            showQr: Boolean(business.upiId),
          }));
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    void AsyncStorage.setItem(KEY, JSON.stringify(card)).catch(() => undefined);
  }, [loaded, card]);

  const set = (key: TextKey) => (value: string) => setCard((current) => ({ ...current, [key]: value }));
  const upiOk = isValidUpiId(card.upiId.trim());

  function print() {
    if (!card.name.trim() && !card.business.trim()) {
      Alert.alert('Add a name', 'Type your name or your business name.');
      return;
    }
    if (card.showQr && cardLayoutHasQr(card.layout) && !upiOk) {
      Alert.alert('Check the UPI ID', 'It looks like name@bank. Turn off the QR to print without it.');
      return;
    }
    openPreview({
      title: `Visiting cards · ${card.name.trim() || card.business.trim()}`,
      kind: 'label',
      html: visitingCardsHtml(card),
      preset: { content: 'text' },
    });
  }

  const footer = <PrimaryButton label="Preview & print 10 cards" icon="print" onPress={print} />;

  return (
    <Screen
      title="Visiting cards"
      eyebrow="Office forms"
      subtitle="10 standard cards (90 × 50 mm) on one A4 sheet, with cut lines. Print on thick paper and cut."
      tabBar={false}
      footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
        <SettingGroup title="Design">
          <TemplatePicker options={CARD_OPTIONS} value={card.layout} onChange={(layout) => setCard((current) => ({ ...current, layout }))} />
        </SettingGroup>
      </Animated.View>

      <View style={controlStyles.card}>
        <Field label="Your name" value={card.name} onChangeText={set('name')} autoCapitalize="words" />
        <Field label="Title" value={card.title} onChangeText={set('title')} placeholder="Proprietor" />
        <Field label="Business name" value={card.business} onChangeText={set('business')} />
        <Field label="Phone" value={card.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Field label="Email" value={card.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
        <Field label="Website" value={card.website} onChangeText={set('website')} autoCapitalize="none" hint="Optional." />
        <Field label="Address" value={card.address} onChangeText={set('address')} multiline hint="Keep it short so it fits the card." />
      </View>

      <View style={controlStyles.card}>
        <ToggleRow
          title="UPI pay QR on the card"
          hint={cardLayoutHasQr(card.layout) ? 'Customers scan to pay you.' : 'This design has no room for a QR. Pick Classic, Bold, Header or Minimal.'}
          icon="qr-code"
          value={card.showQr}
          onChange={(showQr) => setCard((current) => ({ ...current, showQr }))}
        />
        {card.showQr ? (
          <Field
            label="UPI ID"
            value={card.upiId}
            onChangeText={set('upiId')}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="ramstores@okaxis"
            error={card.upiId.trim() && !upiOk ? 'This does not look like a UPI ID yet (name@bank).' : undefined}
          />
        ) : null}
      </View>
    </Screen>
  );
}
