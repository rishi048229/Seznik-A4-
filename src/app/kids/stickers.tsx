import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { FieldRow, FormActionBar, FormField, FormSection } from '@/components/form';
import { Segmented, SettingGroup } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { pickPhotos, toDataUri } from '@/lib/printables/image-data';
import { nameStickersHtml, type StickerCount, type StickerFrame } from '@/lib/printables/kids';

const COUNT_OPTIONS: { value: `${StickerCount}`; label: string; hint: string }[] = [
  { value: '8', label: '8', hint: 'Big' },
  { value: '12', label: '12', hint: 'Medium' },
  { value: '21', label: '21', hint: 'Small' },
];

const FRAME_OPTIONS: { value: StickerFrame; label: string; hint: string }[] = [
  { value: 'stars', label: 'Stars', hint: '★' },
  { value: 'rocket', label: 'Rocket', hint: 'Space' },
  { value: 'flower', label: 'Flower', hint: 'Garden' },
  { value: 'plain', label: 'Plain', hint: 'Simple' },
];

const SUBJECTS = ['English', 'Hindi', 'Maths', 'EVS', 'Science', 'Social Studies', 'Computer', 'GK', 'Drawing', 'Sanskrit'];

export default function StickersScreen() {
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [section, setSection] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [school, setSchool] = useState('');
  const [subjects, setSubjects] = useState<string[]>([]);
  const [count, setCount] = useState<StickerCount>(12);
  const [frame, setFrame] = useState<StickerFrame>('stars');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function toggleSubject(subject: string) {
    setSubjects((current) => (current.includes(subject) ? current.filter((item) => item !== subject) : [...current, subject]));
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
    if (!name.trim()) {
      Alert.alert("Add your child's name", 'The name is the big line on every sticker.');
      return;
    }
    const html = nameStickersHtml({ name, className, section, rollNo, school, subjects, count, frame, photo });
    openPreview({ title: `${name.trim()} name stickers`, kind: 'label', html, preset: { content: photo ? 'photo' : 'text' } });
  }

  return (
    <Screen
      title="Name stickers"
      eyebrow="Kids corner"
      subtitle="Labels for notebooks and books. Print on sticker paper or plain paper and stick with tape."
      tabBar={false}
      backdrop="quiet"
      footer={<FormActionBar summary={{ label: 'On one sheet', value: `${count} stickers` }} primary={{ label: 'Preview & print', icon: 'print', busy, onPress: print }} />}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
        <FormSection id="child" title="Child" hint="Printed on every sticker." icon="person-outline">
          <FormField label="Name" value={name} onChangeText={setName} kind="name" required placeholder="Aarav Sharma" />
          <FieldRow>
            <FormField label="Class" value={className} onChangeText={setClassName} placeholder="3" />
            <FormField label="Section" value={section} onChangeText={setSection} placeholder="B" autoCapitalize="characters" />
            <FormField label="Roll no." value={rollNo} onChangeText={setRollNo} kind="number" placeholder="14" />
          </FieldRow>
          <FormField label="School" value={school} onChangeText={setSchool} kind="name" placeholder="School name" />
        </FormSection>

        <FormSection
          id="subjects"
          title="Subjects"
          hint={subjects.length ? 'Each sticker gets the next subject in turn.' : 'None picked: every sticker gets a blank subject line to write on.'}
          icon="book-outline"
          badge={subjects.length ? `${subjects.length} picked` : undefined}>
          <View style={styles.chips}>
            {SUBJECTS.map((subject) => (
              <Chip key={subject} label={subject} selected={subjects.includes(subject)} onPress={() => toggleSubject(subject)} />
            ))}
          </View>
        </FormSection>

        <FormSection id="look" title="Sheet & frame" icon="grid-outline">
          <SettingGroup title="Stickers per page">
            <Segmented options={COUNT_OPTIONS} value={`${count}`} onChange={(value) => setCount(Number(value) as StickerCount)} />
          </SettingGroup>
          <SettingGroup title="Frame">
            <Segmented options={FRAME_OPTIONS} value={frame} onChange={setFrame} />
          </SettingGroup>
        </FormSection>

        <FormSection id="photo" title="Photo" hint="A small round photo on each sticker, in black and white." icon="image-outline" optional={{ addLabel: 'Add a photo', filled: Boolean(photo) }}>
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
      </Animated.View>
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  stack: {
    gap: Spacing.three,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  field: {
    flex: 1,
    gap: 4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
    borderRadius: 32,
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
