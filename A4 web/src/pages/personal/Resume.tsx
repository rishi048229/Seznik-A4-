import { useState } from 'react';
import { Briefcase, GraduationCap, ImageIcon, Palette, Sparkles, User } from '~/components/icons/glyph';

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
import { ClearFormButton, Field, FieldRow, RepeatRows } from '~/components/form';
import { DesignPicker } from '~/components/DesignPicker';
import { RESUME_OPTIONS } from '@/lib/printables/template-options';
import { SAMPLE_RESUME } from '@/lib/printables/template-previews';
import { confirm } from '~/lib/dialog';
import { EditorPage, Group, useStoredState } from '~/components/ui';
import { fileToDataUri } from '~/lib/print';

import { anyFilled } from '@/lib/forms/fields';

import { PhotoPicker } from './shared';

const MAX_ROWS = 6;

type TextKey = Exclude<keyof ResumeData, 'experience' | 'education'>;

export function Resume() {
  const [data, setData] = useStoredState<ResumeData>('resume.data', EMPTY_RESUME);
  const [template, setTemplate] = useStoredState<ResumeTemplate>('resume.template', 'clean');
  const [photo, setPhoto] = useState<string | null>(null);

  const experience = data.experience?.length ? data.experience : [{ ...EMPTY_JOB }];
  const education = data.education?.length ? data.education : [{ ...EMPTY_SCHOOL }];

  const set = (key: TextKey) => (value: string) => setData((current) => ({ ...current, [key]: value }));
  const setJobs = (next: ResumeJob[]) => setData((current) => ({ ...current, experience: next }));
  const setSchools = (next: ResumeSchool[]) => setData((current) => ({ ...current, education: next }));

  /** Fills the form with a worked example to edit (asks first if something is typed). */
  async function fillExample() {
    const typed = Object.values(data).some((v) => (typeof v === 'string' ? v.trim() !== '' : (v ?? []).some((row) => Object.values(row).some((cell) => cell.trim() !== ''))));
    if (typed && !(await confirm({ title: 'Replace what you typed?', message: 'Every field gets the example text. You can change any of it after.', confirmLabel: 'Fill example' }))) return;
    setData(SAMPLE_RESUME);
  }

  const html = resumeHtml({ ...data, experience, education }, { template, photo: photo ?? undefined });
  const name = data.name.trim();

  return (
    <EditorPage
      title="Resume"
      caption="A clean one-page resume in black and white. Empty parts are left out."
      html={html}
      fileName={name ? `Resume · ${name}` : 'Resume'}>
      <button type="button" className="btn btn-ghost" onClick={() => void fillExample()}>
        <Sparkles size={16} /> Fill with an example
      </button>
      <Group title="Design" icon={<Palette />} hint="Pick a layout. Everything prints in black and white." done>
        <DesignPicker kind="resume" value={template} onChange={setTemplate} options={RESUME_OPTIONS} />
      </Group>

      <Group title="Photo" icon={<ImageIcon />} hint="Optional. Many jobs do not need one. The photo is not saved when you leave." optional={{ addLabel: 'Add a photo', filled: Boolean(photo) }}>
        <PhotoPicker photo={photo} onPick={(file) => void fileToDataUri(file).then(setPhoto)} onRemove={() => setPhoto(null)} />
      </Group>

      <Group title="About you" icon={<User />} hint="Your name and how to reach you." done={anyFilled(data.name) && anyFilled(data.phone, data.email)}>
        <Field label="Full name" value={data.name} onChange={set('name')} kind="name" required placeholder="e.g. Priya Sharma" />
        <Field label="Job title" value={data.title} onChange={set('title')} placeholder="e.g. Accounts executive" />
        <FieldRow>
          <Field label="Phone" kind="phone" value={data.phone} onChange={set('phone')} />
          <Field label="Email" kind="email" value={data.email} onChange={set('email')} />
        </FieldRow>
        <Field label="City" value={data.city} onChange={set('city')} kind="name" placeholder="e.g. Pune" />
        <Field label="Profile" value={data.summary} onChange={set('summary')} kind="multiline" rows={3} hint="Two or three lines about what you do best." />
      </Group>

      <Group title="Experience" icon={<Briefcase />} hint="Latest job first. Use the arrows to reorder." badge={`${experience.length} of ${MAX_ROWS}`} done={experience.some((job) => anyFilled(job.role, job.company))}>
        <RepeatRows
          items={experience}
          onChange={setJobs}
          keyOf={(_, index) => `job-${index}`}
          make={() => ({ ...EMPTY_JOB })}
          duplicate={(job) => ({ ...job })}
          addLabel="Add a job"
          noun="job"
          max={MAX_ROWS}
          min={1}
          renderRow={(job, _index, update) => (
            <>
              <FieldRow>
                <Field label="Role" value={job.role} onChange={(role) => update({ role })} placeholder="e.g. Cashier" />
                <Field label="Company" value={job.company} onChange={(company) => update({ company })} kind="name" />
              </FieldRow>
              <FieldRow>
                <Field label="From" value={job.from} onChange={(from) => update({ from })} placeholder="2021" />
                <Field label="To" value={job.to} onChange={(to) => update({ to })} placeholder="Present" />
              </FieldRow>
              <Field label="What you did" hint="One point per line." value={job.points} onChange={(points) => update({ points })} kind="multiline" rows={3} />
            </>
          )}
        />
      </Group>

      <Group title="Education" icon={<GraduationCap />} hint="Highest first." badge={`${education.length} of ${MAX_ROWS}`} done={education.some((school) => anyFilled(school.course, school.school))}>
        <RepeatRows
          items={education}
          onChange={setSchools}
          keyOf={(_, index) => `school-${index}`}
          make={() => ({ ...EMPTY_SCHOOL })}
          addLabel="Add a course"
          noun="course"
          max={MAX_ROWS}
          min={1}
          renderRow={(school, _index, update) => (
            <>
              <FieldRow>
                <Field label="Course" value={school.course} onChange={(course) => update({ course })} placeholder="e.g. B.Com" />
                <Field label="College / school" value={school.school} onChange={(name) => update({ school: name })} kind="name" />
              </FieldRow>
              <FieldRow>
                <Field label="Year" value={school.year} onChange={(year) => update({ year })} kind="number" maxLength={4} placeholder="2020" />
                <Field label="Marks" value={school.score} onChange={(score) => update({ score })} placeholder="72%" />
              </FieldRow>
            </>
          )}
        />
      </Group>

      <Group title="Skills & languages" icon={<Sparkles />} done={anyFilled(data.skills)}>
        <Field label="Skills" hint="Separate with commas." value={data.skills} onChange={set('skills')} kind="multiline" rows={3} placeholder="Tally, Excel, GST filing" />
        <Field label="Languages" value={data.languages} onChange={set('languages')} placeholder="Hindi, English, Marathi" />
      </Group>

      <ClearFormButton
        what="resume"
        detail="Every field and the photo will be emptied."
        onClear={() => {
          setData(EMPTY_RESUME);
          setPhoto(null);
        }}
      />
    </EditorPage>
  );
}
