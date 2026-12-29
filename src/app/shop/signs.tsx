import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert } from '@/lib/dialog';
import { A4Sheet } from '@/components/a4-sheet';
import { Chip } from '@/components/chip';
import { Segmented, SettingGroup } from '@/components/print-controls';
import { FormActionBar, FormField, FormSection } from '@/components/form';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Spacing, themedStyles } from '@/constants/theme';
import { loadBusiness } from '@/lib/bills/store';
import { openPreview } from '@/lib/open-preview';
import { READY_SIGNS, offerPosterHtml, signHtml, type SignOrientation, type SignStyle } from '@/lib/printables/shop';

type Mode = 'sign' | 'offer';

const STYLE_OPTIONS: { value: SignStyle; label: string; hint: string }[] = [
  { value: 'bold', label: 'Bold', hint: 'Thick' },
  { value: 'outline', label: 'Outline', hint: 'Light on ink' },
  { value: 'banner', label: 'Banner', hint: 'Black band' },
];

const ORIENTATION_OPTIONS: { value: SignOrientation; label: string }[] = [
  { value: 'portrait', label: 'Standing' },
  { value: 'landscape', label: 'Sideways' },
];

const OFFER_TITLES = ['SALE', 'MEGA SALE', 'CLEARANCE', 'NEW ARRIVALS', 'FESTIVE OFFER'];
const OFFER_DEALS = ['50% OFF', 'Buy 1 Get 1 Free', 'Flat ₹100 OFF', 'Up to 70% OFF', 'Free gift on ₹999'];

export default function SignsScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<Mode>(params.mode === 'offer' ? 'offer' : 'sign');
  const [style, setStyle] = useState<SignStyle>('bold');
  const [orientation, setOrientation] = useState<SignOrientation>('landscape');

  // Sign
  const [signId, setSignId] = useState<string | null>(READY_SIGNS[0].id);
  const [headline, setHeadline] = useState(READY_SIGNS[0].en);
  const [hindi, setHindi] = useState(READY_SIGNS[0].hi);
  const [subline, setSubline] = useState('');

  // Offer
  const [title, setTitle] = useState('SALE');
  const [offer, setOffer] = useState('50% OFF');
  const [details, setDetails] = useState('On all items');
  const [validTill, setValidTill] = useState('');
  const [shopName, setShopName] = useState('');

  useEffect(() => {
    let alive = true;
    void loadBusiness().then((business) => {
      if (alive && business.name) setShopName((current) => current || business.name);
    });
    return () => {
      alive = false;
    };
  }, []);

  function pickSign(id: string) {
    const sign = READY_SIGNS.find((item) => item.id === id);
    if (!sign) return;
    setSignId(id);
    setHeadline(sign.en);
    setHindi(sign.hi);
    setSubline(sign.sub ?? '');
  }

  function print() {
    if (mode === 'sign') {
      if (!headline.trim() && !hindi.trim()) {
        Alert.alert('Add some words', 'Type what the sign should say.');
        return;
      }
      openPreview({
        title: `${headline.trim() || hindi.trim()} sign`,
        kind: 'document',
        html: signHtml({ headline: headline.trim() || hindi.trim(), hindi: headline.trim() ? hindi : '', subline, style, orientation }),
        preset: { content: 'text' },
      });
      return;
    }
    if (!title.trim() && !offer.trim()) {
      Alert.alert('Add the offer', 'Type a title or the offer first.');
      return;
    }
    openPreview({
      title: `${title.trim() || 'Offer'} poster`,
      kind: 'document',
      html: offerPosterHtml({ title, offer, details, validTill, shopName, style, orientation }),
      preset: { content: 'text' },
    });
  }

  const footer = <FormActionBar summary={{ label: 'One A4 sheet', value: orientation === 'landscape' ? 'Landscape' : 'Portrait' }} primary={{ label: 'Preview & print', icon: 'print', onPress: print }} />;
  const landscape = orientation === 'landscape';
  const banner = style === 'banner';

  return (
    <Screen
      title={mode === 'sign' ? 'Shop signs' : 'Offer poster'}
      eyebrow="Shop kit"
      subtitle="One big, clear A4 sign. Hindi prints too."
      tabBar={false}
      backdrop="quiet"
      footer={footer}>
      <Segmented
        options={[
          { value: 'sign', label: 'Sign', hint: 'Open, closed…', icon: 'storefront' },
          { value: 'offer', label: 'Offer poster', hint: 'Sale, % off', icon: 'megaphone' },
        ]}
        value={mode}
        onChange={setMode}
      />

      <A4Sheet landscape={landscape}>
        <View style={[styles.previewFrame, style === 'outline' ? styles.frameDouble : style === 'banner' ? styles.frameThin : styles.frameBold]}>
          {mode === 'sign' ? (
            <>
              <View style={banner ? styles.band : undefined}>
                <ThemedText style={[styles.previewHead, banner && styles.onBand]} numberOfLines={3} adjustsFontSizeToFit>
                  {headline || hindi || 'Your sign'}
                </ThemedText>
              </View>
              {hindi && headline ? (
                <ThemedText style={styles.previewLine} numberOfLines={2} adjustsFontSizeToFit>
                  {hindi}
                </ThemedText>
              ) : null}
              {subline ? (
                <ThemedText style={styles.previewSmall} numberOfLines={2}>
                  {subline}
                </ThemedText>
              ) : null}
            </>
          ) : (
            <>
              {shopName ? <ThemedText style={styles.previewSmall}>{shopName.toUpperCase()}</ThemedText> : null}
              <View style={banner ? styles.band : undefined}>
                <ThemedText style={[styles.previewHead, banner && styles.onBand]} numberOfLines={2} adjustsFontSizeToFit>
                  {title || 'SALE'}
                </ThemedText>
              </View>
              {offer ? (
                <View style={styles.offerBox}>
                  <ThemedText style={[styles.previewLine, styles.onBand]} numberOfLines={2} adjustsFontSizeToFit>
                    {offer}
                  </ThemedText>
                </View>
              ) : null}
              {details ? (
                <ThemedText style={styles.previewSmall} numberOfLines={2}>
                  {details}
                </ThemedText>
              ) : null}
              {validTill.trim() ? <ThemedText style={styles.previewSmall}>Offer valid till {validTill.trim()}</ThemedText> : null}
            </>
          )}
        </View>
      </A4Sheet>

      {mode === 'sign' ? (
        <Animated.View key="sign" entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          <FormSection id="ready" title="Ready signs" hint="Tap one to start, then change the words." icon="flash-outline">
            <View style={styles.chips}>
              {READY_SIGNS.map((sign) => (
                <Chip key={sign.id} label={sign.en} selected={sign.id === signId} onPress={() => pickSign(sign.id)} />
              ))}
            </View>
          </FormSection>
          <FormSection id="words" title="Words on the sign" icon="create-outline">
            <FormField
              label="Big words"
              value={headline}
              onChangeText={(value) => {
                setHeadline(value);
                setSignId(null);
              }}
              placeholder="e.g. OPEN"
              autoCapitalize="characters"
            />
            <FormField
              label="Hindi line"
              value={hindi}
              onChangeText={(value) => {
                setHindi(value);
                setSignId(null);
              }}
              placeholder="जैसे: दुकान खुली है"
              hint="Optional. Leave empty for English only."
            />
            <FormField label="Small line" value={subline} onChangeText={setSubline} placeholder="e.g. 9 AM – 9 PM, Sunday closed" hint="Optional: timings, phone number, a note." />
          </FormSection>
        </Animated.View>
      ) : (
        <Animated.View key="offer" entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
          <FormSection id="offer" title="The offer" hint="Tap a suggestion or type your own." icon="megaphone-outline">
            <View style={styles.chips}>
              {OFFER_TITLES.map((item) => (
                <Chip key={item} label={item} selected={title === item} onPress={() => setTitle(item)} />
              ))}
            </View>
            <FormField label="Title" value={title} onChangeText={setTitle} placeholder="SALE" autoCapitalize="characters" />
            <View style={styles.chips}>
              {OFFER_DEALS.map((item) => (
                <Chip key={item} label={item} selected={offer === item} onPress={() => setOffer(item)} />
              ))}
            </View>
            <FormField label="The deal" value={offer} onChangeText={setOffer} placeholder="50% OFF" autoCapitalize="characters" />
            <FormField label="Details" value={details} onChangeText={setDetails} placeholder="On all sarees and kurtis" />
          </FormSection>
          <FormSection id="shop" title="Shop & dates" icon="storefront-outline">
            <FormField label="Valid till" value={validTill} onChangeText={setValidTill} placeholder="31 Dec" hint="Optional, e.g. 31 Dec or Diwali." />
            <FormField label="Shop name" value={shopName} onChangeText={setShopName} kind="name" placeholder="Your shop" />
          </FormSection>
        </Animated.View>
      )}

      <FormSection id="look" title="Look & page" icon="color-palette-outline">
        <SettingGroup title="Look">
          <Segmented options={STYLE_OPTIONS} value={style} onChange={setStyle} />
        </SettingGroup>
        <SettingGroup title="Page">
          <Segmented options={ORIENTATION_OPTIONS} value={orientation} onChange={setOrientation} />
        </SettingGroup>
      </FormSection>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  previewFrame: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 6,
  },
  frameBold: {
    borderWidth: 3,
    borderColor: '#000',
  },
  frameDouble: {
    borderWidth: 3,
    borderColor: '#000',
    borderStyle: 'dotted',
  },
  frameThin: {
    borderWidth: 1,
    borderColor: '#000',
  },
  band: {
    alignSelf: 'stretch',
    backgroundColor: '#000',
    paddingVertical: 4,
  },
  onBand: {
    color: '#fff',
  },
  offerBox: {
    backgroundColor: '#000',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  previewHead: {
    color: '#000',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
    textAlign: 'center',
  },
  previewLine: {
    color: '#000',
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  previewSmall: {
    color: '#000',
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
})
);
