import { attempt } from '@/lib/attempt';
import { Alert, confirm, showError } from '@/lib/dialog';
import AsyncStorage from '@/lib/sync/synced-storage';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ClearFormButton, FieldRow, FormActionBar, FormField, FormJumpBar, FormSection, FormSections, RepeatRows } from '@/components/form';
import { SettingGroup } from '@/components/print-controls';
import { PrimaryButton } from '@/components/primary-button';
import { Screen } from '@/components/screen';
import { TemplatePicker } from '@/components/template-picker';
import { RESUME_OPTIONS } from '@/lib/printables/template-options';
import { SAMPLE_RESUME } from '@/lib/printables/template-previews';
import { Colors, Spacing, themedStyles } from '@/constants/theme';
import { openPreview } from '@/lib/open-preview';
import { keepFileOr } from '@/lib/keep-file';
import { pickPhotos, toDataUri } from '@/lib/printables/image-data';
import { anyFilled } from '@/lib/forms/fields';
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

  /** Fills the form with a worked example to edit (asks first if something is typed). */
  async function fillExample() {
    const typed = Object.values(data).some((v) => (typeof v === 'string' ? v.trim() !== '' : v.some((row) => Object.values(row).some((cell) => cell.trim() !== ''))));
    if (typed && !(await confirm({ title: 'Replace what you typed?', message: 'Every field gets the example text. You can change any of it after.', confirmLabel: 'Fill example' }))) return;
    setData(SAMPLE_RESUME);
  }

  const set = (key: TextKey) => (value: string) => setData((current) => ({ ...current, [key]: value }));
  const setJobs = (experience: ResumeJob[]) => setData((current) => ({ ...current, experience }));
  const setSchools = (education: ResumeSchool[]) => setData((current) => ({ ...current, education }));

  async function choosePhoto() {
    const done = await attempt(async () => {
      const [picked] = await pickPhotos();
      // The picker's file is in the cache, which Android may clear: keep our own copy so the photo is still there later.
      if (picked) setPhoto({ uri: keepFileOr(picked.uri, 'photos', `resume-${Date.now()}`, photo?.uri), mimeType: picked.mimeType });
    });
    if (!done.ok) {
      showError('Could not add the photo', done.error, 'Try another photo.');
    }
  }

  async function print() {
    if (!data.name.trim()) {
      Alert.alert('Add your name first', 'A resume needs your name at the top.');
      return;
    }
    setBusy(true);
    const done = await attempt(async () => {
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
    });
    if (!done.ok) {
      showError('Could not prepare the page', done.error, 'Try again.');
    }
    setBusy(false);
  }

  const footer = <FormActionBar primary={{ label: 'Preview & print', icon: 'print', busy, onPress: () => void print() }} />;
  const jobsFilled = data.experience.some((job) => anyFilled(job.role, job.company, job.points));
  const schoolsFilled = data.education.some((school) => anyFilled(school.course, school.school));

  return (
    <Screen title="Resume" eyebrow="Documents" subtitle="A clean one-page resume in black and white. Empty parts are left out." tabBar={false} footer={footer}>
      <FormSections>
        <PrimaryButton label="Fill with an example" icon="sparkles" variant="secondary" onPress={() => void fillExample()} />
        <FormJumpBar
          items={[
            { id: 'design', title: 'Design', done: true },
            { id: 'you', title: 'About you', done: anyFilled(data.name) && anyFilled(data.phone, data.email) },
            { id: 'work', title: 'Experience', done: jobsFilled },
            { id: 'study', title: 'Education', done: schoolsFilled },
            { id: 'skills', title: 'Skills', done: anyFilled(data.skills) },
          ]}
        />

        <FormSection id="design" title="Design" hint="Pick a layout. Everything prints in black and white." icon="color-palette-outline">
          <SettingGroup title="Layout">
            <TemplatePicker kind="resume" options={RESUME_OPTIONS} value={template} onChange={setTemplate} />
          </SettingGroup>
        </FormSection>

        <FormSection id="photo" title="Photo" hint="Optional. Many jobs do not need one." icon="image-outline" optional={{ addLabel: 'Add a photo', filled: Boolean(photo) }}>
          <View style={styles.photoRow}>
            {photo ? <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" /> : null}
            <View style={styles.photoButtons}>
              <PrimaryButton label={photo ? 'Change photo' : 'Choose photo'} icon="image" variant="secondary" onPress={() => void choosePhoto()} />
              {photo ? <PrimaryButton label="Remove" icon="trash" variant="ghost" onPress={() => setPhoto(null)} /> : null}
            </View>
          </View>
        </FormSection>

        <FormSection id="you" title="About you" hint="Your name and how to reach you." icon="person-outline">
          <FormField label="Full name" value={data.name} onChangeText={set('name')} kind="name" required placeholder="e.g. Priya Sharma" />
          <FormField label="Job title" value={data.title} onChangeText={set('title')} placeholder="e.g. Accounts executive" />
          <FieldRow>
            <FormField label="Phone" value={data.phone} onChangeText={set('phone')} kind="phone" />
            <FormField label="City" value={data.city} onChangeText={set('city')} kind="name" placeholder="e.g. Pune" />
          </FieldRow>
          <FormField label="Email" value={data.email} onChangeText={set('email')} kind="email" />
          <FormField label="Profile" value={data.summary} onChangeText={set('summary')} kind="multiline" hint="Two or three lines about what you do best." />
        </FormSection>

        <FormSection id="work" title="Experience" hint="Latest job first. Use the arrows to reorder." icon="briefcase-outline" badge={`${data.experience.length} of ${MAX_ROWS}`}>
          <RepeatRows
            items={data.experience}
            onChange={setJobs}
            keyOf={(_, index) => `job-${index}`}
            make={() => ({ ...EMPTY_JOB })}
            duplicate={(job) => ({ ...job })}
            addLabel="Add a job"
            noun="job"
            max={MAX_ROWS}
            min={1}
            renderRow={(job, _index, update) => (
              <View style={styles.block}>
                <FieldRow>
                  <FormField label="Role" value={job.role} onChangeText={(role) => update({ role })} placeholder="e.g. Cashier" />
                  <FormField label="Company" value={job.company} onChangeText={(company) => update({ company })} kind="name" />
                </FieldRow>
                <FieldRow>
                  <FormField label="From" value={job.from} onChangeText={(from) => update({ from })} placeholder="2021" />
                  <FormField label="To" value={job.to} onChangeText={(to) => update({ to })} placeholder="Present" />
                </FieldRow>
                <FormField label="What you did" value={job.points} onChangeText={(points) => update({ points })} kind="multiline" hint="One point per line." />
              </View>
            )}
          />
        </FormSection>

        <FormSection id="study" title="Education" hint="Highest first." icon="school-outline" badge={`${data.education.length} of ${MAX_ROWS}`}>
          <RepeatRows
            items={data.education}
            onChange={setSchools}
            keyOf={(_, index) => `school-${index}`}
            make={() => ({ ...EMPTY_SCHOOL })}
            addLabel="Add a course"
            noun="course"
            max={MAX_ROWS}
            min={1}
            renderRow={(school, _index, update) => (
              <View style={styles.block}>
                <FormField label="Course" value={school.course} onChangeText={(course) => update({ course })} placeholder="e.g. B.Com" />
                <FormField label="College / school" value={school.school} onChangeText={(name) => update({ school: name })} kind="name" />
                <FieldRow>
                  <FormField label="Year" value={school.year} onChangeText={(year) => update({ year })} kind="number" placeholder="2020" maxLength={4} />
                  <FormField label="Marks" value={school.score} onChangeText={(score) => update({ score })} placeholder="72%" />
                </FieldRow>
              </View>
            )}
          />
        </FormSection>

        <FormSection id="skills" title="Skills & languages" icon="sparkles-outline">
          <FormField label="Skills" value={data.skills} onChangeText={set('skills')} kind="multiline" hint="Separate with commas: Tally, Excel, GST filing" />
          <FormField label="Languages" value={data.languages} onChangeText={set('languages')} placeholder="Hindi, English, Marathi" />
        </FormSection>
      </FormSections>

      <ClearFormButton
        what="resume"
        detail="Every field and the photo will be emptied."
        onClear={() => {
          setData(EMPTY_RESUME);
          setPhoto(null);
        }}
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
})
);
