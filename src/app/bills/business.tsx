import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Alert } from '@/lib/dialog';
import { StatePicker } from '@/components/bill-fields';
import { FieldRow, FormActionBar, FormField, FormJumpBar, FormSection, FormSections } from '@/components/form';
import { SettingGroup, ToggleRow } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { SignaturePad } from '@/components/signature-pad';
import { TemplatePicker } from '@/components/template-picker';
import { Spacing, themedStyles } from '@/constants/theme';
import { gstinState, isValidGstin, isValidUpiId } from '@/lib/bills/gst';
import { EMPTY_PROFILE, loadBusiness, saveBusiness } from '@/lib/bills/store';
import type { BusinessProfile } from '@/lib/bills/types';
import { BILL_OPTIONS } from '@/lib/printables/template-options';
import { anyFilled } from '@/lib/forms/fields';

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
      footer={<FormActionBar primary={{ label: 'Save details', icon: 'checkmark', disabled: !loaded, onPress: () => void save() }} />}>
      <FormSections>
        <FormJumpBar
          items={[
            { id: 'shop', title: 'Business', done: anyFilled(profile.name, profile.address) },
            { id: 'paid', title: 'Getting paid', done: anyFilled(profile.upiId, profile.accountNo) },
            { id: 'bills', title: 'Bill settings', done: true },
            { id: 'sign', title: 'Signature', done: profile.signature.length > 0 },
          ]}
        />

        <FormSection id="shop" title="Business" hint="Printed at the top of every bill." icon="storefront-outline">
          <FormField label="Business name" value={profile.name} onChangeText={(v) => set('name', v)} kind="name" required placeholder="e.g. Sharma General Store" />
          <FormField label="Address" value={profile.address} onChangeText={(v) => set('address', v)} kind="multiline" placeholder="Shop no., street, city, PIN" />
          <FormField
            label="GSTIN"
            value={profile.gstin}
            kind="gstin"
            onChangeText={(gstin) => setProfile((current) => ({ ...current, gstin, state: gstinState(gstin) || current.state }))}
            hint="Leave empty if you are not registered. The state fills itself in."
            validate={(value) => (isValidGstin(value) ? undefined : 'This GSTIN does not look right. Check each letter.')}
          />
          <StatePicker label="State" value={profile.state} onChange={(code) => set('state', code)} />
          <FieldRow>
            <FormField label="Phone" value={profile.phone} onChangeText={(v) => set('phone', v)} kind="phone" />
            <FormField label="Email" value={profile.email} onChangeText={(v) => set('email', v)} kind="email" />
          </FieldRow>
        </FormSection>

        <FormSection id="paid" title="Getting paid" hint="Bills get a QR your customer scans to pay the exact amount." icon="wallet-outline">
          <FormField
            label="UPI ID"
            value={profile.upiId}
            onChangeText={(v) => set('upiId', v)}
            kind="upi"
            placeholder="yourshop@okaxis"
            validate={(value) => (isValidUpiId(value) ? undefined : 'A UPI ID looks like name@bank.')}
          />
        </FormSection>

        <FormSection
          id="bank"
          title="Bank account"
          hint="Printed on bills for bank transfers."
          icon="card-outline"
          optional={{ addLabel: 'Add bank details', filled: anyFilled(profile.bankName, profile.accountNo, profile.ifsc) }}>
          <FormField label="Bank name" value={profile.bankName} onChangeText={(v) => set('bankName', v)} kind="name" placeholder="e.g. State Bank of India" />
          <FieldRow>
            <FormField label="Account no." value={profile.accountNo} onChangeText={(v) => set('accountNo', v)} kind="number" maxLength={18} />
            <FormField label="IFSC" value={profile.ifsc} onChangeText={(v) => set('ifsc', v)} kind="ifsc" />
          </FieldRow>
        </FormSection>

        <FormSection id="bills" title="Bill settings" hint="Design, numbering and the small print." icon="receipt-outline">
          <SettingGroup title="Bill design">
            <TemplatePicker options={BILL_OPTIONS} value={profile.billTemplate ?? 'classic'} onChange={(v) => set('billTemplate', v)} />
          </SettingGroup>
          <FormField
            label="Bill number prefix"
            value={profile.prefix}
            onChangeText={(v) => set('prefix', v.replace(/[^\w-]/g, '').toUpperCase().slice(0, 8))}
            autoCapitalize="characters"
            placeholder="INV"
            hint={`Bills are numbered ${profile.prefix || 'INV'}/25-26/001, ${profile.prefix || 'INV'}/25-26/002… and start again each April.`}
          />
          <ToggleRow title="Composition scheme" hint="Issue a Bill of Supply without GST" icon="document-text" value={profile.composition} onChange={(v) => set('composition', v)} />
          <FormField label="Terms printed on bills" value={profile.terms} onChangeText={(v) => set('terms', v)} kind="multiline" placeholder="e.g. Goods once sold will not be taken back." />
        </FormSection>

        <FormSection id="sign" title="Signature" hint="Drawn once, printed on bills, slips and receipts when you choose." icon="create-outline">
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
        </FormSection>
      </FormSections>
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
