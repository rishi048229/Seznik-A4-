import { Alert, showError } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { Segmented, SettingGroup, ToggleRow, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker, type TemplateOption, type ThumbSpec } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import {
  CARD_OCCASIONS,
  CARD_STYLES,
  cardHtml,
  cardOccasion,
  defaultCardMessage,
  isCardOccasionId,
  isCardStyle,
  type CardFormat,
  type CardLanguage,
  type CardOccasionId,
  type CardStyle,
} from '@/lib/printables/cards';
import { pickPhotos, toDataUri } from '@/lib/printables/image-data';

const OCCASION_ICONS: Record<CardOccasionId, AppIconName> = {
  diwali: 'flame',
  holi: 'color-palette',
  rakhi: 'ribbon',
  eid: 'moon',
  christmas: 'snow',
  'new-year': 'sparkles',
  ganesh: 'flower',
  navratri: 'musical-notes',
  birthday: 'gift',
  anniversary: 'heart',
  wedding: 'diamond',
  'griha-pravesh': 'home',
  baby: 'happy',
  'thank-you': 'thumbs-up',
  'get-well': 'sunny',
};

const LANGUAGE_OPTIONS: { value: CardLanguage; label: string; hint: string }[] = [
  { value: 'en', label: 'English', hint: 'Happy Diwali' },
  { value: 'hi', label: 'हिंदी', hint: 'शुभ दीपावली' },
  { value: 'both', label: 'Both', hint: 'Hindi + English' },
];

const FORMAT_OPTIONS: { value: CardFormat; label: string; hint: string }[] = [
  { value: 'folded', label: 'Folded', hint: 'A5 card' },
  { value: 'flat', label: 'Full page', hint: 'One A4' },
  { value: 'two', label: 'Two', hint: 'A5 each' },
  { value: 'four', label: 'Four', hint: 'Postcards' },
];

const FORMAT_NOTES: Record<CardFormat, string> = {
  folded: 'Fold the sheet across the dashed line with the print outside. The front stands upright and the message is on the back.',
  flat: 'Everything on one portrait page. Good for invitations to put up or hand out.',
  two: 'Two cards on one sheet. Cut along the dashed line.',
  four: 'Four postcard-size cards. Cut along the dashed lines.',
};

const EMPTY_INVITE = { names: '', date: '', time: '', venue: '', rsvp: '' };

const STYLE_KEY = 'a4.cards.style.v1';

/** Drawn thumbnails for each card style. */
const STYLE_THUMBS: Record<CardStyle, ThumbSpec> = {
  classic: { layout: 'card', header: 'none', border: 'double' },
  royal: { layout: 'card', header: 'none', border: 'ornate' },
  modern: { layout: 'single', header: 'bar', border: undefined },
  minimal: { layout: 'card', header: 'none', border: 'thin' },
  floral: { layout: 'card', header: 'center', border: 'double' },
  festive: { layout: 'card', header: 'band', border: 'thick' },
};

function styleOptions(format: CardFormat): TemplateOption<CardStyle>[] {
  const landscape = format === 'folded' || format === 'two';
  return CARD_STYLES.map((item) => ({
    value: item.id,
    label: item.label,
    hint: item.hint,
    thumb: { ...STYLE_THUMBS[item.id], landscape },
  }));
}

export default function CardsScreen() {
  const params = useLocalSearchParams<{ occasion?: string }>();
  const [occasionId, setOccasionId] = useState<CardOccasionId>(() => (isCardOccasionId(params.occasion) ? params.occasion : 'diwali'));
  const occasion = cardOccasion(occasionId);
  const [language, setLanguage] = useState<CardLanguage>('both');
  const [format, setFormat] = useState<CardFormat>('folded');
  const [heading, setHeading] = useState(occasion.en);
  const [headingHi, setHeadingHi] = useState(occasion.hi);
  const [message, setMessage] = useState(() => defaultCardMessage(occasion, 'both'));
  const [from, setFrom] = useState('');
  const [withInvite, setWithInvite] = useState(occasion.invitation);
  const [invite, setInvite] = useState(EMPTY_INVITE);
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [style, setStyle] = useState<CardStyle>('classic');

  // Remember the last design so the next card starts in the same look.
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(STYLE_KEY)
      .then((saved) => {
        if (alive && isCardStyle(saved)) setStyle(saved);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  function pickStyle(next: CardStyle) {
    setStyle(next);
    void AsyncStorage.setItem(STYLE_KEY, next).catch(() => undefined);
  }

  function pickOccasion(id: CardOccasionId) {
    const next = cardOccasion(id);
    setOccasionId(id);
    setHeading(next.en);
    setHeadingHi(next.hi);
    setMessage(defaultCardMessage(next, language));
    setWithInvite(next.invitation);
  }

  function pickVariant(en: string, hi: string) {
    setHeading(en);
    setHeadingHi(hi);
  }

  function pickLanguage(next: CardLanguage) {
    // Swap the message only if it is still the untouched default.
    if (message === defaultCardMessage(occasion, language)) setMessage(defaultCardMessage(occasion, next));
    setLanguage(next);
  }

  async function addPhoto() {
    try {
      const [picked] = await pickPhotos();
      if (!picked) return;
      setBusy(true);
      setPhoto(await toDataUri(picked.uri, picked.mimeType));
    } catch (error) {
      showError('Could not add the photo', error, 'Try again.');
    } finally {
      setBusy(false);
    }
  }

  function print() {
    const title = (language === 'hi' ? headingHi : heading).trim() || occasion.label;
    if (!heading.trim() && !headingHi.trim()) {
      Alert.alert('Add a heading', 'Type what the card should say on the front.');
      return;
    }
    const html = cardHtml({
      occasion: occasionId,
      language,
      format,
      heading,
      headingHi,
      message,
      from,
      photo,
      invite: withInvite ? invite : null,
      style,
    });
    openPreview({ title: `${title} card`, kind: 'template', html, preset: { content: photo ? 'photo' : 'text' } });
  }

  const setField = (key: keyof typeof EMPTY_INVITE) => (value: string) => setInvite((current) => ({ ...current, [key]: value }));

  return (
    <Screen
      title="Cards & invitations"
      eyebrow="For every occasion"
      subtitle="Festival greetings and invitations in Hindi and English, with line-art borders that print sharp in black."
      tabBar={false}
      backdrop="quiet"
      footer={<PrimaryButton label="Print card" icon="print" onPress={print} disabled={busy} />}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
        <View style={controlStyles.card}>
          <SettingGroup title="Occasion">
            <View style={styles.chips}>
              {CARD_OCCASIONS.map((item) => (
                <Chip
                  key={item.id}
                  label={item.label}
                  icon={OCCASION_ICONS[item.id]}
                  selected={item.id === occasionId}
                  onPress={() => pickOccasion(item.id)}
                />
              ))}
            </View>
          </SettingGroup>
        </View>

        <View style={controlStyles.card}>
          <SettingGroup title="Design" note="Every design works for every occasion and card size.">
            <TemplatePicker options={styleOptions(format)} value={style} onChange={pickStyle} />
          </SettingGroup>
        </View>

        <View style={controlStyles.card}>
          <SettingGroup title="Language">
            <Segmented options={LANGUAGE_OPTIONS} value={language} onChange={pickLanguage} />
          </SettingGroup>
          <SettingGroup title="Card size" note={FORMAT_NOTES[format]}>
            <Segmented options={FORMAT_OPTIONS} value={format} onChange={setFormat} />
          </SettingGroup>
        </View>

        <View style={controlStyles.card}>
          <SettingGroup title="Heading">
            {occasion.variants ? (
              <View style={styles.chips}>
                {[{ en: occasion.en, hi: occasion.hi }, ...occasion.variants].map((variant) => (
                  <Chip
                    key={variant.en}
                    label={language === 'hi' ? variant.hi : variant.en}
                    selected={heading === variant.en && headingHi === variant.hi}
                    onPress={() => pickVariant(variant.en, variant.hi)}
                  />
                ))}
              </View>
            ) : null}
            {language !== 'hi' ? (
              <TextInput
                value={heading}
                onChangeText={setHeading}
                placeholder="Happy Diwali"
                placeholderTextColor={Colors.light.muted}
                style={controlStyles.input}
                accessibilityLabel="Heading in English"
              />
            ) : null}
            {language !== 'en' ? (
              <TextInput
                value={headingHi}
                onChangeText={setHeadingHi}
                placeholder="शुभ दीपावली"
                placeholderTextColor={Colors.light.muted}
                style={controlStyles.input}
                accessibilityLabel="Heading in Hindi"
              />
            ) : null}
          </SettingGroup>
          <SettingGroup title="Message" note="Each line prints as its own line.">
            <TextInput
              value={message}
              onChangeText={setMessage}
              multiline
              placeholder="Your wishes"
              placeholderTextColor={Colors.light.muted}
              style={[controlStyles.input, styles.multiline]}
              accessibilityLabel="Message"
            />
          </SettingGroup>
          <SettingGroup title={withInvite ? 'Invited by' : 'From'}>
            <TextInput
              value={from}
              onChangeText={setFrom}
              placeholder="Sharma family"
              placeholderTextColor={Colors.light.muted}
              style={controlStyles.input}
              accessibilityLabel="From"
            />
          </SettingGroup>
        </View>

        <View style={controlStyles.card}>
          <ToggleRow
            title="Event details"
            hint="Names, date, time, venue and RSVP, for an invitation"
            icon="calendar"
            value={withInvite}
            onChange={setWithInvite}
          />
          {withInvite ? (
            <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.fields}>
              <Field label={occasionId === 'wedding' ? 'Bride and groom' : 'Names'} value={invite.names} onChange={setField('names')} placeholder={occasionId === 'wedding' ? 'Rahul & Priya' : 'Aarav turns 5'} />
              <View style={styles.row}>
                <Field label="Date" value={invite.date} onChange={setField('date')} placeholder="Sun, 14 Feb 2027" flex />
                <Field label="Time" value={invite.time} onChange={setField('time')} placeholder="7 pm onwards" flex />
              </View>
              <Field label="Venue" value={invite.venue} onChange={setField('venue')} placeholder="Hall name, area, city" multiline />
              <Field label="RSVP / contact" value={invite.rsvp} onChange={setField('rsvp')} placeholder="98765 43210" />
            </Animated.View>
          ) : null}
        </View>

        <View style={controlStyles.card}>
          <SettingGroup title="Photo on the front" note="Optional. Prints in black and white in place of the drawing.">
            {photo ? (
              <View style={styles.photoRow}>
                <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" />
                <View style={styles.flex}>
                  <PrimaryButton label="Change" icon="images" variant="secondary" onPress={() => void addPhoto()} />
                </View>
                <AnimatedPressable accessibilityLabel="Remove photo" onPress={() => setPhoto(null)} style={styles.remove}>
                  <AppIcon name="close" size={20} color={Colors.light.text} />
                </AnimatedPressable>
              </View>
            ) : (
              <PrimaryButton label="Add a photo" icon="image" variant="secondary" onPress={() => void addPhoto()} disabled={busy} />
            )}
          </SettingGroup>
        </View>
      </Animated.View>
    </Screen>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  flex,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  flex?: boolean;
}) {
  return (
    <View style={[styles.field, flex && styles.flex]}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.light.muted}
        multiline={multiline}
        style={[controlStyles.input, multiline && styles.multilineSmall]}
        accessibilityLabel={label}
      />
    </View>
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
    gap: Spacing.two,
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  multilineSmall: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  fields: {
    gap: Spacing.two,
  },
  field: {
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  photo: {
    width: 64,
    height: 64,
    borderRadius: 14,
    backgroundColor: Colors.light.backgroundElement,
  },
  remove: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.backgroundElement,
  },
})
);
