import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { attempt } from '@/lib/attempt';
import { Alert, showError } from '@/lib/dialog';
import { FieldRow, FormActionBar, FormField, FormSection } from '@/components/form';
import { Segmented, SettingGroup } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { isValidUpiId, upiLink } from '@/lib/bills/gst';
import { loadBusiness, saveBusiness } from '@/lib/bills/store';
import type { BusinessProfile } from '@/lib/bills/types';
import { openPreview } from '@/lib/open-preview';
import { anyFilled } from '@/lib/forms/fields';
import { qrSvg } from '@/lib/printables/codes';
import { UPI_LAYOUTS, upiStandeeHtml, type UpiLayout } from '@/lib/printables/shop';

export default function UpiStandeeScreen() {
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [shopName, setShopName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [layout, setLayout] = useState<UpiLayout>('standee');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadBusiness().then((business) => {
      if (!alive) return;
      setProfile(business);
      setShopName((current) => current || business.name);
      setUpiId((current) => current || business.upiId);
      setPhone((current) => current || business.phone);
    });
    return () => {
      alive = false;
    };
  }, []);

  const cleanId = upiId.trim();
  const valid = isValidUpiId(cleanId);
  const fixedAmount = Number(amount.replace(/[^\d.]/g, '')) || 0;
  const link = valid ? upiLink({ upiId: cleanId, name: shopName, amount: fixedAmount, note }) : '';
  const unsaved = Boolean(profile && valid && (profile.upiId !== cleanId || (shopName.trim() && profile.name !== shopName.trim())));

  async function saveToBusiness() {
    if (!profile || !valid) return;
    setSaving(true);
    const done = await attempt(async () => {
      const next = { ...profile, upiId: cleanId, name: shopName.trim() || profile.name, phone: profile.phone || phone.trim() };
      await saveBusiness(next);
      setProfile(next);
      Alert.alert('Saved', 'Your bills will now show this UPI QR too.');
    });
    if (!done.ok) {
      showError('Could not save', done.error, 'Try again.');
    }
    setSaving(false);
  }

  function print() {
    if (!valid) {
      Alert.alert('Check the UPI ID', 'It looks like name@bank, for example ramstores@okaxis. You can find it in your UPI app under your profile.');
      return;
    }
    openPreview({
      title: `${shopName.trim() || 'UPI'} pay QR`,
      kind: 'label',
      html: upiStandeeHtml({ shopName, upiId: cleanId, amount: fixedAmount || undefined, phone, note, layout }),
      preset: { content: 'text' },
    });
  }

  const footer = <FormActionBar summary={valid ? undefined : { label: 'Still needed', value: 'UPI ID' }} primary={{ label: 'Preview & print', icon: 'print', onPress: print }} />;

  return (
    <Screen
      title="UPI pay standee"
      eyebrow="Shop kit"
      subtitle="Customers scan it with any UPI app and the money comes straight to you."
      tabBar={false}
      backdrop="quiet"
      footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.qrCard}>
        {valid ? (
          <>
            <ThemedText type="subheading" style={styles.center} numberOfLines={2}>
              {shopName.trim() || 'Your shop'}
            </ThemedText>
            <View style={styles.qrBox}>
              <SvgXml xml={qrSvg(link, 200)} width={200} height={200} />
            </View>
            <ThemedText type="small" style={styles.center}>
              {cleanId}
              {fixedAmount ? `  ·  ₹${fixedAmount}` : ''}
            </ThemedText>
            <ThemedText type="caption" themeColor="textSecondary" style={styles.center}>
              Test it: scan this with your own UPI app before printing.
            </ThemedText>
          </>
        ) : (
          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            Type your UPI ID below to see your QR.
          </ThemedText>
        )}
      </Animated.View>

      <FormSection id="pay" title="Where money goes" hint="Find your UPI ID in your UPI app, under your profile." icon="wallet-outline">
        <FormField
          label="UPI ID"
          value={upiId}
          onChangeText={setUpiId}
          kind="upi"
          required
          placeholder="ramstores@okaxis"
          validate={(value) => (isValidUpiId(value) ? undefined : 'This does not look like a UPI ID yet (name@bank).')}
        />
        <FormField label="Shop name" value={shopName} onChangeText={setShopName} kind="name" placeholder="Ram General Store" />
        {unsaved ? (
          <PrimaryButton label={saving ? 'Saving…' : 'Save UPI ID to my business'} icon="save" variant="secondary" disabled={saving} onPress={() => void saveToBusiness()} />
        ) : null}
      </FormSection>

      <FormSection
        id="extras"
        title="Phone, amount & note"
        hint="Phone under the QR, a fixed price, or a thank-you line."
        icon="add-circle-outline"
        optional={{ addLabel: 'Add phone, fixed amount or a note', filled: anyFilled(phone, amount, note) }}>
        <FieldRow>
          <FormField label="Phone" value={phone} onChangeText={setPhone} kind="phone" />
          <FormField label="Fixed amount" value={amount} onChangeText={setAmount} kind="currency" hint="Empty: customer types it." />
        </FieldRow>
        <FormField label="Note" value={note} onChangeText={setNote} placeholder="Thank you!" />
      </FormSection>

      <FormSection id="layout" title="Layout" icon="grid-outline">
        <SettingGroup title="On the sheet">
          <Segmented
            options={(Object.keys(UPI_LAYOUTS) as UpiLayout[]).map((key) => ({ value: key, label: UPI_LAYOUTS[key].label, hint: UPI_LAYOUTS[key].hint }))}
            value={layout}
            onChange={setLayout}
          />
        </SettingGroup>
      </FormSection>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  qrCard: {
    alignItems: 'center',
    gap: Spacing.two,
    padding: 18,
    borderRadius: 22,
    backgroundColor: Colors.light.surface,
    borderWidth: 1,
    borderColor: Glass.solidBorder,
    boxShadow: Glass.shadow,
  },
  qrBox: {
    padding: 8,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000',
    backgroundColor: '#fff',
  },
  center: {
    textAlign: 'center',
  },
})
);
