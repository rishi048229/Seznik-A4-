import { useState } from 'react';
import { useSearchParams } from 'react-router';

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
  type InviteDetails,
} from '@/lib/printables/cards';
import { rememberedDesign } from '@/lib/canvas/plan';
import { greetingOptions } from '@/lib/printables/template-options';
import { DesignPicker } from '~/components/DesignPicker';
import { useAccountUser } from '~/lib/sync/status';
import { ChoiceGrid, EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';
import { fileToDataUri } from '~/lib/print';

import { PhotoPicker } from './shared';

const LANGUAGES: { value: CardLanguage; label: string; hint: string }[] = [
  { value: 'en', label: 'English', hint: 'Happy Diwali' },
  { value: 'hi', label: 'हिंदी', hint: 'शुभ दीपावली' },
  { value: 'both', label: 'Both', hint: 'Hindi + English' },
];

const FORMATS: { value: CardFormat; label: string; hint: string }[] = [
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

const EMPTY_INVITE: InviteDetails = { names: '', date: '', time: '', venue: '', rsvp: '' };

export function Cards() {
  const [params] = useSearchParams();
  const start = params.get('occasion') ?? undefined;
  const [occasionId, setOccasionId] = useState<CardOccasionId>(() => (isCardOccasionId(start) ? start : 'diwali'));
  const occasion = cardOccasion(occasionId);
  const [storedStyle, setStyle] = useStoredState<CardStyle>('cards.style', 'classic');
  const plan = useAccountUser()?.plan;
  const style: CardStyle = isCardStyle(storedStyle) ? rememberedDesign(greetingOptions('folded'), storedStyle, 'classic', plan) : 'classic';
  const [language, setLanguage] = useStoredState<CardLanguage>('cards.language', 'both');
  const [format, setFormat] = useStoredState<CardFormat>('cards.format', 'folded');
  const [from, setFrom] = useStoredState<string>('cards.from', '');
  const [heading, setHeading] = useState(occasion.en);
  const [headingHi, setHeadingHi] = useState(occasion.hi);
  const [message, setMessage] = useState(() => defaultCardMessage(occasion, language));
  const [withInvite, setWithInvite] = useState(occasion.invitation);
  const [invite, setInvite] = useState<InviteDetails>(EMPTY_INVITE);
  const [photo, setPhoto] = useState<string | null>(null);

  function pickOccasion(id: CardOccasionId) {
    const next = cardOccasion(id);
    setOccasionId(id);
    setHeading(next.en);
    setHeadingHi(next.hi);
    // A message typed by hand stays; only the ready-made one changes with the occasion.
    if (!message.trim() || message === defaultCardMessage(occasion, language)) setMessage(defaultCardMessage(next, language));
    setWithInvite(next.invitation);
  }

  function pickLanguage(next: CardLanguage) {
    // Swap the message only if it is still the untouched default.
    if (message === defaultCardMessage(occasion, language)) setMessage(defaultCardMessage(occasion, next));
    setLanguage(next);
  }

  const setField = (key: keyof InviteDetails) => (value: string) => setInvite((current) => ({ ...current, [key]: value }));

  const variants = occasion.variants ? [{ en: occasion.en, hi: occasion.hi }, ...occasion.variants] : null;
  const variantIndex = variants ? variants.findIndex((variant) => variant.en === heading && variant.hi === headingHi) : -1;

  const hasHeading = Boolean(heading.trim() || headingHi.trim());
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
  const title = (language === 'hi' ? headingHi : heading).trim() || occasion.label;

  return (
    <EditorPage
      title="Cards & invitations"
      caption="Festival greetings and invitations in Hindi and English, with line-art borders that print sharp in black."
      html={html}
      fileName={`${title} card`}
      kind="template"
      canPrint={hasHeading}
      emptyHint="Type a heading for the front of the card.">
      <Group title="Occasion">
        <Segmented value={occasionId} options={CARD_OCCASIONS.map((item) => ({ value: item.id, label: item.label }))} onChange={pickOccasion} />
      </Group>

      <Group title="Design">
        <p className="caption">Every design works for every occasion and card size.</p>
        <DesignPicker kind="greeting" value={style} onChange={setStyle} options={CARD_STYLES.map((item) => ({ value: item.id, label: item.label, hint: item.hint, premium: item.premium }))} />
      </Group>

      <Group title="Language and size">
        <ChoiceGrid label="Language" value={language} onChange={pickLanguage} options={LANGUAGES} />
        <ChoiceGrid label="Card size" value={format} onChange={setFormat} options={FORMATS} />
        <p className="caption">{FORMAT_NOTES[format]}</p>
      </Group>

      <Group title="Words">
        {variants ? (
          <Segmented
            label="Heading"
            value={String(variantIndex)}
            options={variants.map((variant, index) => ({ value: String(index), label: language === 'hi' ? variant.hi : variant.en }))}
            onChange={(value) => {
              const variant = variants[Number(value)];
              if (!variant) return;
              setHeading(variant.en);
              setHeadingHi(variant.hi);
            }}
          />
        ) : null}
        {language !== 'hi' ? <TextField label="Heading in English" value={heading} onChange={setHeading} placeholder="Happy Diwali" /> : null}
        {language !== 'en' ? <TextField label="Heading in Hindi" value={headingHi} onChange={setHeadingHi} placeholder="शुभ दीपावली" /> : null}
        <TextField label="Message" hint="each line prints as its own line" value={message} onChange={setMessage} multiline rows={5} placeholder="Your wishes" />
        <TextField label={withInvite ? 'Invited by' : 'From'} value={from} onChange={setFrom} placeholder="Sharma family" />
      </Group>

      <Group title="Event details">
        <Toggle label="Add names, date, time, venue and RSVP" checked={withInvite} onChange={setWithInvite} />
        {withInvite ? (
          <>
            <TextField
              label={occasionId === 'wedding' ? 'Bride and groom' : 'Names'}
              value={invite.names}
              onChange={setField('names')}
              placeholder={occasionId === 'wedding' ? 'Rahul & Priya' : 'Aarav turns 5'}
            />
            <div className="row">
              <TextField label="Date" value={invite.date} onChange={setField('date')} placeholder="Sun, 14 Feb 2027" />
              <TextField label="Time" value={invite.time} onChange={setField('time')} placeholder="7 pm onwards" />
            </div>
            <TextField label="Venue" value={invite.venue} onChange={setField('venue')} placeholder="Hall name, area, city" multiline rows={2} />
            <TextField label="RSVP / contact" value={invite.rsvp} onChange={setField('rsvp')} placeholder="98765 43210" />
          </>
        ) : null}
      </Group>

      <Group title="Photo on the front">
        <p className="caption">Optional. Prints in black and white in place of the drawing.</p>
        <PhotoPicker photo={photo} square addLabel="Add a photo" onPick={(file) => void fileToDataUri(file).then(setPhoto)} onRemove={() => setPhoto(null)} />
      </Group>
    </EditorPage>
  );
}
