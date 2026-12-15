import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Alert, showError } from '@/lib/dialog';
import { AnimatedPressable } from '@/components/animated-pressable';
import { AppIcon } from '@/components/app-icon';
import { Chip } from '@/components/chip';
import { Segmented, SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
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
      footer={<PrimaryButton label={`Print ${count} stickers`} icon="print" onPress={print} disabled={busy} />}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={styles.stack}>
        <View style={controlStyles.card}>
          <SettingGroup title="Name">
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Aarav Sharma"
              placeholderTextColor={Colors.light.muted}
              style={controlStyles.input}
              accessibilityLabel="Name"
            />
          </SettingGroup>
          <View style={styles.row}>
            <Field label="Class" value={className} onChange={setClassName} placeholder="3" />
            <Field label="Section" value={section} onChange={setSection} placeholder="B" />
            <Field label="Roll no." value={rollNo} onChange={setRollNo} placeholder="14" />
          </View>
          <Field label="School" value={school} onChange={setSchool} placeholder="School name" />
        </View>

        <View style={controlStyles.card}>
          <SettingGroup title="Subjects" note={subjects.length ? 'Each sticker gets the next subject in turn.' : 'None picked: every sticker gets a blank subject line to write on.'}>
            <View style={styles.chips}>
              {SUBJECTS.map((subject) => (
                <Chip key={subject} label={subject} selected={subjects.includes(subject)} onPress={() => toggleSubject(subject)} />
              ))}
            </View>
          </SettingGroup>
        </View>

        <View style={controlStyles.card}>
          <SettingGroup title="Stickers per page">
            <Segmented options={COUNT_OPTIONS} value={`${count}`} onChange={(value) => setCount(Number(value) as StickerCount)} />
          </SettingGroup>
          <SettingGroup title="Frame">
            <Segmented options={FRAME_OPTIONS} value={frame} onChange={setFrame} />
          </SettingGroup>
          <SettingGroup title="Photo" note="Optional. A small round photo on each sticker, in black and white.">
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

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <View style={styles.field}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.light.muted}
        style={controlStyles.input}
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
