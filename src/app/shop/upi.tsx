import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { Alert, showError } from '@/lib/dialog';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Glass, Spacing, themedStyles } from '@/constants/theme';
import { isValidUpiId, upiLink } from '@/lib/bills/gst';
import { loadBusiness, saveBusiness } from '@/lib/bills/store';
import type { BusinessProfile } from '@/lib/bills/types';
import { openPreview } from '@/lib/open-preview';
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
    try {
      const next = { ...profile, upiId: cleanId, name: shopName.trim() || profile.name, phone: profile.phone || phone.trim() };
      await saveBusiness(next);
      setProfile(next);
      Alert.alert('Saved', 'Your bills will now show this UPI QR too.');
    } catch (error) {
      showError('Could not save', error, 'Try again.');
    } finally {
      setSaving(false);
    }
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

  const footer = <PrimaryButton label="Preview & print" icon="print" disabled={!valid} onPress={print} />;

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

      <View style={controlStyles.card}>
        <SettingGroup title="UPI ID" note={upiId && !valid ? 'This does not look like a UPI ID yet (name@bank).' : 'Find it in your UPI app, under your profile.'}>
          <TextInput
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="ramstores@okaxis"
            placeholderTextColor={Colors.light.muted}
            style={controlStyles.input}
          />
        </SettingGroup>
        <SettingGroup title="Shop name">
          <TextInput value={shopName} onChangeText={setShopName} placeholder="Ram General Store" placeholderTextColor={Colors.light.muted} style={controlStyles.input} />
        </SettingGroup>
        <SettingGroup title="Phone" note="Optional, printed under the QR.">
          <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="98xxxxxxxx" placeholderTextColor={Colors.light.muted} style={controlStyles.input} />
        </SettingGroup>
        <SettingGroup title="Fixed amount" note="Optional: for one price, like ₹10 parking. Leave empty so customers type the amount.">
          <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={Colors.light.muted} style={controlStyles.input} />
        </SettingGroup>
        <SettingGroup title="Note" note="Optional, e.g. Thank you!">
          <TextInput value={note} onChangeText={setNote} placeholder="Thank you!" placeholderTextColor={Colors.light.muted} style={controlStyles.input} />
        </SettingGroup>
        {unsaved ? (
          <PrimaryButton label={saving ? 'Saving…' : 'Save UPI ID to my business'} icon="save" variant="secondary" disabled={saving} onPress={() => void saveToBusiness()} />
        ) : null}
      </View>

      <View style={controlStyles.card}>
        <SettingGroup title="Layout">
          <Segmented
            options={(Object.keys(UPI_LAYOUTS) as UpiLayout[]).map((key) => ({ value: key, label: UPI_LAYOUTS[key].label, hint: UPI_LAYOUTS[key].hint }))}
            value={layout}
            onChange={setLayout}
          />
        </SettingGroup>
      </View>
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
