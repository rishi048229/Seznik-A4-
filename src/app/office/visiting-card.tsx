import { Alert } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { useEffect, useState } from 'react';

import { ClearFormButton, FieldRow, FormActionBar, FormField, FormSection } from '@/components/form';
import { SettingGroup, ToggleRow } from '@/components/print-controls';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { isValidUpiId } from '@/lib/bills/gst';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import { anyFilled } from '@/lib/forms/fields';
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

  const footer = <FormActionBar summary={{ label: 'On one sheet', value: '10 cards' }} primary={{ label: 'Preview & print', icon: 'print', onPress: print }} />;

  return (
    <Screen
      title="Visiting cards"
      eyebrow="Office forms"
      subtitle="10 standard cards (90 × 50 mm) on one A4 sheet, with cut lines. Print on thick paper and cut."
      tabBar={false}
      footer={footer}>
      <FormSection id="you" title="You & your business" hint="Your name or your business name is enough." icon="person-outline">
        <FieldRow>
          <FormField label="Your name" value={card.name} onChangeText={set('name')} kind="name" placeholder="e.g. Ram Kumar" />
          <FormField label="Title" value={card.title} onChangeText={set('title')} placeholder="Proprietor" />
        </FieldRow>
        <FormField label="Business name" value={card.business} onChangeText={set('business')} kind="name" placeholder="e.g. Ram Stores" />
      </FormSection>

      <FormSection id="contact" title="Contact" hint="Filled from your business details the first time." icon="call-outline">
        <FormField label="Phone" value={card.phone} onChangeText={set('phone')} kind="phone" />
        <FormField label="Email" value={card.email} onChangeText={set('email')} kind="email" />
        <FormField label="Address" value={card.address} onChangeText={set('address')} kind="multiline" hint="Keep it short so it fits the card." />
      </FormSection>

      <FormSection id="web" title="Website" hint="Optional." icon="globe-outline" optional={{ addLabel: 'Add a website', filled: anyFilled(card.website) }}>
        <FormField label="Website" value={card.website} onChangeText={set('website')} kind="url" />
      </FormSection>

      <FormSection id="design" title="Design & UPI QR" icon="color-palette-outline">
        <SettingGroup title="Design">
          <TemplatePicker kind="card" options={CARD_OPTIONS} value={card.layout} onChange={(layout) => setCard((current) => ({ ...current, layout }))} />
        </SettingGroup>
        <ToggleRow
          title="UPI pay QR on the card"
          hint={cardLayoutHasQr(card.layout) ? 'Customers scan to pay you.' : 'This design has no room for a QR. Pick Classic, Bold, Header or Minimal.'}
          icon="qr-code"
          value={card.showQr}
          onChange={(showQr) => setCard((current) => ({ ...current, showQr }))}
        />
        {card.showQr ? (
          <FormField
            label="UPI ID"
            value={card.upiId}
            onChangeText={set('upiId')}
            kind="upi"
            required
            placeholder="ramstores@okaxis"
            validate={(value) => (isValidUpiId(value) ? undefined : 'This does not look like a UPI ID yet (name@bank).')}
          />
        ) : null}
      </FormSection>

      <ClearFormButton what="visiting card" onClear={() => setCard(EMPTY)} />
    </Screen>
  );
}
