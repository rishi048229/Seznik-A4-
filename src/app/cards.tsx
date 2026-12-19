import { Alert, showError } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { FieldRow, FormActionBar, FormField, FormJumpBar, FormSection, FormSections } from '@/components/form';
import { Segmented, SettingGroup, ToggleRow } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker, type TemplateOption, type ThumbSpec } from '@/components/template-picker';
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
      footer={<FormActionBar summary={{ label: 'Card', value: occasion.en }} primary={{ label: 'Preview & print', icon: 'print', busy, onPress: print }} />}>
      <FormSections>
        <FormJumpBar
          items={[
            { id: 'occasion', title: 'Occasion', done: true },
            { id: 'design', title: 'Design', done: true },
            { id: 'words', title: 'Words', done: Boolean(message.trim()) },
            { id: 'invite', title: 'Event', done: withInvite && Boolean(invite.names.trim() || invite.date.trim()) },
            { id: 'photo', title: 'Photo', done: Boolean(photo) },
          ]}
        />

        <FormSection id="occasion" title="Occasion" hint="Sets the heading, message and drawing." icon="gift-outline">
          <View style={styles.chips}>
            {CARD_OCCASIONS.map((item) => (
              <Chip key={item.id} label={item.label} icon={OCCASION_ICONS[item.id]} selected={item.id === occasionId} onPress={() => pickOccasion(item.id)} />
            ))}
          </View>
        </FormSection>

        <FormSection id="design" title="Design & size" hint="Every design works for every occasion and card size." icon="color-palette-outline">
          <SettingGroup title="Design">
            <TemplatePicker options={styleOptions(format)} value={style} onChange={pickStyle} />
          </SettingGroup>
          <SettingGroup title="Language">
            <Segmented options={LANGUAGE_OPTIONS} value={language} onChange={pickLanguage} />
          </SettingGroup>
          <SettingGroup title="Card size" note={FORMAT_NOTES[format]}>
            <Segmented options={FORMAT_OPTIONS} value={format} onChange={setFormat} />
          </SettingGroup>
        </FormSection>

        <FormSection id="words" title="Words" hint="Heading, your message and who it is from." icon="create-outline">
          {occasion.variants ? (
            <SettingGroup title="Heading ideas">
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
            </SettingGroup>
          ) : null}
          {language !== 'hi' ? <FormField label="Heading (English)" value={heading} onChangeText={setHeading} placeholder="Happy Diwali" autoCapitalize="words" /> : null}
          {language !== 'en' ? <FormField label="Heading (Hindi)" value={headingHi} onChangeText={setHeadingHi} placeholder="शुभ दीपावली" /> : null}
          <FormField label="Message" value={message} onChangeText={setMessage} kind="multiline" placeholder="Your wishes" hint="Each line prints as its own line." />
          <FormField label={withInvite ? 'Invited by' : 'From'} value={from} onChangeText={setFrom} kind="name" placeholder="Sharma family" />
        </FormSection>

        <FormSection id="invite" title="Invitation" hint="Names, date, time, venue and RSVP." icon="calendar-outline">
          <ToggleRow title="Add event details" hint="Turns the card into an invitation." icon="calendar" value={withInvite} onChange={setWithInvite} />
          {withInvite ? (
            <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.fields}>
              <FormField
                label={occasionId === 'wedding' ? 'Bride and groom' : 'Names'}
                value={invite.names}
                onChangeText={setField('names')}
                kind="name"
                placeholder={occasionId === 'wedding' ? 'Rahul & Priya' : 'Aarav turns 5'}
              />
              <FieldRow>
                <FormField label="Date" value={invite.date} onChangeText={setField('date')} placeholder="Sun, 14 Feb 2027" />
                <FormField label="Time" value={invite.time} onChangeText={setField('time')} placeholder="7 pm onwards" />
              </FieldRow>
              <FormField label="Venue" value={invite.venue} onChangeText={setField('venue')} kind="multiline" placeholder="Hall name, area, city" />
              <FormField label="RSVP / contact" value={invite.rsvp} onChangeText={setField('rsvp')} placeholder="98765 43210" />
            </Animated.View>
          ) : null}
        </FormSection>

        <FormSection
          id="photo"
          title="Photo on the front"
          hint="Prints in black and white in place of the drawing."
          icon="image-outline"
          optional={{ addLabel: 'Add a photo to the front', filled: Boolean(photo) }}>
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
            <PrimaryButton label="Choose a photo" icon="image" variant="secondary" onPress={() => void addPhoto()} disabled={busy} />
          )}
        </FormSection>
      </FormSections>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  fields: {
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
