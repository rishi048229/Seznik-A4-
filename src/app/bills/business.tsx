import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Alert } from '@/lib/dialog';
import { Field, StatePicker } from '@/components/bill-fields';
import { ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { SignaturePad } from '@/components/signature-pad';
import { TemplatePicker } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Spacing, themedStyles } from '@/constants/theme';
import { gstinState, isValidGstin, isValidUpiId } from '@/lib/bills/gst';
import { EMPTY_PROFILE, loadBusiness, saveBusiness } from '@/lib/bills/store';
import type { BusinessProfile } from '@/lib/bills/types';
import { BILL_OPTIONS } from '@/lib/printables/template-options';

export default function BusinessScreen() {
  const [profile, setProfile] = useState<BusinessProfile>(EMPTY_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    void loadBusiness().then((saved) => {
      setProfile(saved);
      setLoaded(true);
    });
  }, []);

  function set<K extends keyof BusinessProfile>(key: K, value: BusinessProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  const gstinError = profile.gstin && !isValidGstin(profile.gstin) ? 'This GSTIN does not look right. Check each letter.' : undefined;
  const upiError = profile.upiId && !isValidUpiId(profile.upiId) ? 'A UPI ID looks like name@bank' : undefined;

  async function save() {
    if (!profile.name.trim()) {
      Alert.alert('Business name', 'Add your shop or business name first.');
      return;
    }
    await saveBusiness({ ...profile, gstin: profile.gstin.trim().toUpperCase(), upiId: profile.upiId.trim() });
    router.back();
  }

  return (
    <Screen
      title="Your business"
      eyebrow="Bill book"
      subtitle="Printed at the top of every bill. Kept only on this phone."
      tabBar={false}
      backdrop="quiet"
      footer={<PrimaryButton label="Save" icon="checkmark" disabled={!loaded} onPress={() => void save()} />}>
      <View style={controlStyles.card}>
        <Field label="Business name" value={profile.name} onChangeText={(v) => set('name', v)} placeholder="Sharma General Store" />
        <Field label="Address" value={profile.address} onChangeText={(v) => set('address', v)} placeholder="Shop no., street, city, PIN" multiline />
        <Field
          label="GSTIN"
          value={profile.gstin}
          autoCapitalize="characters"
          maxLength={15}
          onChangeText={(v) => {
            const gstin = v.toUpperCase();
            setProfile((current) => ({ ...current, gstin, state: gstinState(gstin) || current.state }));
          }}
          placeholder="27ABCDE1234F1Z5 (leave empty if not registered)"
          error={gstinError}
        />
        <StatePicker label="State" value={profile.state} onChange={(code) => set('state', code)} />
        <Field label="Phone" value={profile.phone} onChangeText={(v) => set('phone', v)} keyboardType="phone-pad" placeholder="98xxxxxxxx" />
        <Field label="Email" value={profile.email} onChangeText={(v) => set('email', v)} keyboardType="email-address" autoCapitalize="none" />
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Getting paid</ThemedText>
        <Field
          label="UPI ID"
          value={profile.upiId}
          onChangeText={(v) => set('upiId', v.trim())}
          autoCapitalize="none"
          placeholder="yourshop@okaxis"
          hint="Bills get a QR code your customer can scan to pay the exact amount."
          error={upiError}
        />
        <Field label="Bank name" value={profile.bankName} onChangeText={(v) => set('bankName', v)} placeholder="Optional" />
        <View style={styles.row}>
          <View style={styles.flex}>
            <Field label="Account no." value={profile.accountNo} onChangeText={(v) => set('accountNo', v)} keyboardType="number-pad" />
          </View>
          <View style={styles.flex}>
            <Field label="IFSC" value={profile.ifsc} onChangeText={(v) => set('ifsc', v.toUpperCase())} autoCapitalize="characters" maxLength={11} />
          </View>
        </View>
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Bill settings</ThemedText>
        <ThemedText type="smallBold">Bill design</ThemedText>
        <TemplatePicker options={BILL_OPTIONS} value={profile.billTemplate ?? 'classic'} onChange={(v) => set('billTemplate', v)} />
        <Field
          label="Bill number prefix"
          value={profile.prefix}
          onChangeText={(v) => set('prefix', v.replace(/[^\w-]/g, '').toUpperCase().slice(0, 8))}
          autoCapitalize="characters"
          hint={`Bills are numbered ${profile.prefix || 'INV'}/25-26/001, ${profile.prefix || 'INV'}/25-26/002… and start again each April.`}
        />
        <ToggleRow
          title="Composition scheme"
          hint="Issue a Bill of Supply without GST"
          icon="document-text"
          value={profile.composition}
          onChange={(v) => set('composition', v)}
        />
        <Field label="Terms printed on bills" value={profile.terms} onChangeText={(v) => set('terms', v)} multiline />
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Signature</ThemedText>
        {signing || profile.signature.length === 0 ? (
          <>
            <SignaturePad strokes={profile.signature} onChange={(strokes) => set('signature', strokes)} />
            <View style={styles.row}>
              <PrimaryButton label="Clear" icon="trash" variant="ghost" onPress={() => set('signature', [])} style={styles.flex} />
              <PrimaryButton label="Done" icon="checkmark" variant="secondary" onPress={() => setSigning(false)} style={styles.flex} />
            </View>
          </>
        ) : (
          <>
            <View pointerEvents="none">
              <SignaturePad strokes={profile.signature} onChange={() => {}} />
            </View>
            <PrimaryButton label="Sign again" icon="create" variant="ghost" onPress={() => setSigning(true)} />
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
})
);
