import { Alert } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Field } from '@/components/bill-fields';
import { SettingGroup, controlStyles } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker, type TemplateOption } from '@/components/template-picker';
import { ThemedText } from '@/components/themed-text';
import { Motion } from '@/constants/motion';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { pickPhotos, toDataUri } from '@/lib/printables/image-data';
import {
  EMPTY_JOB,
  EMPTY_RESUME,
  EMPTY_SCHOOL,
  resumeHtml,
  type ResumeData,
  type ResumeJob,
  type ResumeSchool,
  type ResumeTemplate,
} from '@/lib/printables/resume';

const KEY = 'a4.resume.v1';
const MAX_ROWS = 6;

type Saved = { data: ResumeData; template: ResumeTemplate; photo: { uri: string; mimeType?: string } | null };
type TextKey = Exclude<keyof ResumeData, 'experience' | 'education'>;

const RESUME_DESIGNS: TemplateOption<ResumeTemplate>[] = [
  { value: 'clean', label: 'Clean', hint: 'Classic', thumb: { header: 'left', photo: 'right', rules: true } },
  { value: 'executive', label: 'Executive', hint: 'Bold name bar', thumb: { header: 'bar', photo: 'right', rules: true }, tag: 'New' },
  { value: 'sidebar', label: 'Sidebar', hint: 'Two columns', thumb: { header: 'none', layout: 'sidebar-left', photo: 'center', rules: true } },
  { value: 'timeline', label: 'Timeline', hint: 'Dates on a line', thumb: { header: 'left', layout: 'sidebar-left', photo: 'left' }, tag: 'New' },
  { value: 'elegant', label: 'Elegant', hint: 'Centred serif', thumb: { header: 'center', photo: 'center', rules: true }, tag: 'New' },
  { value: 'compact', label: 'Compact', hint: 'Fits more', thumb: { header: 'left', layout: 'two-col', rules: true } },
];

export default function ResumeScreen() {
  const [data, setData] = useState<ResumeData>(EMPTY_RESUME);
  const [template, setTemplate] = useState<ResumeTemplate>('clean');
  const [photo, setPhoto] = useState<Saved['photo']>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const saved = JSON.parse(raw) as Partial<Saved>;
        if (saved.data) setData({ ...EMPTY_RESUME, ...saved.data });
        if (saved.template) setTemplate(saved.template);
        if (saved.photo) setPhoto(saved.photo);
      })
      .catch(() => undefined)
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const saved: Saved = { data, template, photo };
    void AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => undefined);
  }, [loaded, data, template, photo]);

  const set = (key: TextKey) => (value: string) => setData((current) => ({ ...current, [key]: value }));
  const setJob = (index: number, key: keyof ResumeJob) => (value: string) =>
    setData((current) => ({ ...current, experience: current.experience.map((job, i) => (i === index ? { ...job, [key]: value } : job)) }));
  const setSchool = (index: number, key: keyof ResumeSchool) => (value: string) =>
    setData((current) => ({ ...current, education: current.education.map((school, i) => (i === index ? { ...school, [key]: value } : school)) }));

  async function choosePhoto() {
    const [picked] = await pickPhotos();
    if (picked) setPhoto({ uri: picked.uri, mimeType: picked.mimeType });
  }

  async function print() {
    setBusy(true);
    try {
      let photoData: string | undefined;
      if (photo) {
        try {
          photoData = await toDataUri(photo.uri, photo.mimeType);
        } catch {
          Alert.alert('Photo not found', 'The photo could not be read, so the resume is made without it. Pick it again to add it back.');
          setPhoto(null);
        }
      }
      openPreview({
        title: `Resume${data.name.trim() ? ` · ${data.name.trim()}` : ''}`,
        kind: 'document',
        html: resumeHtml(data, { template, photo: photoData }),
        preset: { content: photoData ? 'photo' : 'text' },
      });
    } finally {
      setBusy(false);
    }
  }

  const footer = <PrimaryButton label={busy ? 'Preparing…' : 'Preview & print'} icon="print" disabled={busy} onPress={() => void print()} />;

  return (
    <Screen title="Resume" eyebrow="Documents" subtitle="A clean one-page resume in black and white. Empty parts are left out." tabBar={false} footer={footer}>
      <Animated.View entering={FadeIn.duration(Motion.enterMs)} style={controlStyles.card}>
        <SettingGroup title="Design">
          <TemplatePicker options={RESUME_DESIGNS} value={template} onChange={setTemplate} />
        </SettingGroup>
        <SettingGroup title="Photo" note="Optional. Many jobs do not need one.">
          <View style={styles.photoRow}>
            {photo ? <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" /> : null}
            <View style={styles.photoButtons}>
              <PrimaryButton label={photo ? 'Change photo' : 'Add photo'} icon="image" variant="secondary" onPress={() => void choosePhoto()} />
              {photo ? <PrimaryButton label="Remove" icon="trash" variant="ghost" onPress={() => setPhoto(null)} /> : null}
            </View>
          </View>
        </SettingGroup>
      </Animated.View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">About you</ThemedText>
        <Field label="Full name" value={data.name} onChangeText={set('name')} autoCapitalize="words" />
        <Field label="Job title" value={data.title} onChangeText={set('title')} placeholder="Accounts executive" />
        <Field label="Phone" value={data.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Field label="Email" value={data.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
        <Field label="City" value={data.city} onChangeText={set('city')} />
        <Field label="Profile" value={data.summary} onChangeText={set('summary')} multiline hint="Two or three lines about what you do best." />
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Experience</ThemedText>
        {data.experience.map((job, index) => (
          <View key={index} style={[styles.block, index > 0 && styles.blockLine]}>
            <Field label="Role" value={job.role} onChangeText={setJob(index, 'role')} />
            <Field label="Company" value={job.company} onChangeText={setJob(index, 'company')} />
            <View style={styles.pair}>
              <View style={styles.flex}>
                <Field label="From" value={job.from} onChangeText={setJob(index, 'from')} placeholder="2021" />
              </View>
              <View style={styles.flex}>
                <Field label="To" value={job.to} onChangeText={setJob(index, 'to')} placeholder="Present" />
              </View>
            </View>
            <Field label="What you did" value={job.points} onChangeText={setJob(index, 'points')} multiline hint="One point per line." />
            {data.experience.length > 1 ? (
              <PrimaryButton
                label="Remove this job"
                icon="trash"
                variant="ghost"
                onPress={() => setData((current) => ({ ...current, experience: current.experience.filter((_, i) => i !== index) }))}
              />
            ) : null}
          </View>
        ))}
        {data.experience.length < MAX_ROWS ? (
          <PrimaryButton
            label="Add a job"
            icon="add"
            variant="secondary"
            onPress={() => setData((current) => ({ ...current, experience: [...current.experience, { ...EMPTY_JOB }] }))}
          />
        ) : null}
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Education</ThemedText>
        {data.education.map((school, index) => (
          <View key={index} style={[styles.block, index > 0 && styles.blockLine]}>
            <Field label="Course" value={school.course} onChangeText={setSchool(index, 'course')} placeholder="B.Com" />
            <Field label="College / school" value={school.school} onChangeText={setSchool(index, 'school')} />
            <View style={styles.pair}>
              <View style={styles.flex}>
                <Field label="Year" value={school.year} onChangeText={setSchool(index, 'year')} placeholder="2020" />
              </View>
              <View style={styles.flex}>
                <Field label="Marks" value={school.score} onChangeText={setSchool(index, 'score')} placeholder="72%" />
              </View>
            </View>
            {data.education.length > 1 ? (
              <PrimaryButton
                label="Remove this course"
                icon="trash"
                variant="ghost"
                onPress={() => setData((current) => ({ ...current, education: current.education.filter((_, i) => i !== index) }))}
              />
            ) : null}
          </View>
        ))}
        {data.education.length < MAX_ROWS ? (
          <PrimaryButton
            label="Add a course"
            icon="add"
            variant="secondary"
            onPress={() => setData((current) => ({ ...current, education: [...current.education, { ...EMPTY_SCHOOL }] }))}
          />
        ) : null}
      </View>

      <View style={controlStyles.card}>
        <ThemedText type="subheading">Skills & languages</ThemedText>
        <Field label="Skills" value={data.skills} onChangeText={set('skills')} multiline hint="Separate with commas: Tally, Excel, GST filing" />
        <Field label="Languages" value={data.languages} onChangeText={set('languages')} hint="Hindi, English, Marathi" />
      </View>

      <PrimaryButton
        label="Clear everything"
        icon="trash"
        variant="ghost"
        onPress={() =>
          Alert.alert('Clear the resume?', 'Every field and the photo will be emptied.', [
            { text: 'Keep', style: 'cancel' },
            {
              text: 'Clear',
              style: 'destructive',
              onPress: () => {
                setData(EMPTY_RESUME);
                setPhoto(null);
              },
            },
          ])
        }
      />
    </Screen>
  );
}

const styles = themedStyles(() =>
  StyleSheet.create({
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  photo: { width: 72, height: 90, borderRadius: 8, borderWidth: 1, borderColor: Colors.light.text },
  photoButtons: { flex: 1, gap: Spacing.two },
  block: { gap: Spacing.two },
  blockLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.light.text, paddingTop: Spacing.three },
  pair: { flexDirection: 'row', gap: Spacing.two },
  flex: { flex: 1 },
})
);
