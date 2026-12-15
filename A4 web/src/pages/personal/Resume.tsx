import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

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
import { ChoiceGrid, EditorPage, Group, TextField, useStoredState } from '~/components/ui';
import { fileToDataUri } from '~/lib/print';

import { ClearButton, PhotoPicker } from './shared';

const MAX_ROWS = 6;

type TextKey = Exclude<keyof ResumeData, 'experience' | 'education'>;

const DESIGNS: { value: ResumeTemplate; label: string; hint: string }[] = [
  { value: 'clean', label: 'Clean', hint: 'Classic' },
  { value: 'executive', label: 'Executive', hint: 'Bold name bar' },
  { value: 'sidebar', label: 'Sidebar', hint: 'Two columns' },
  { value: 'timeline', label: 'Timeline', hint: 'Dates on a line' },
  { value: 'elegant', label: 'Elegant', hint: 'Centred serif' },
  { value: 'compact', label: 'Compact', hint: 'Fits more' },
];

export function Resume() {
  const [data, setData] = useStoredState<ResumeData>('resume.data', EMPTY_RESUME);
  const [template, setTemplate] = useStoredState<ResumeTemplate>('resume.template', 'clean');
  const [photo, setPhoto] = useState<string | null>(null);

  const experience = data.experience?.length ? data.experience : [{ ...EMPTY_JOB }];
  const education = data.education?.length ? data.education : [{ ...EMPTY_SCHOOL }];

  const set = (key: TextKey) => (value: string) => setData((current) => ({ ...current, [key]: value }));
  const setJob = (index: number, key: keyof ResumeJob) => (value: string) =>
    setData((current) => ({ ...current, experience: current.experience.map((job, i) => (i === index ? { ...job, [key]: value } : job)) }));
  const setSchool = (index: number, key: keyof ResumeSchool) => (value: string) =>
    setData((current) => ({ ...current, education: current.education.map((school, i) => (i === index ? { ...school, [key]: value } : school)) }));

  const html = resumeHtml({ ...data, experience, education }, { template, photo: photo ?? undefined });
  const name = data.name.trim();

  return (
    <EditorPage
      title="Resume"
      caption="A clean one-page resume in black and white. Empty parts are left out."
      html={html}
      fileName={name ? `Resume · ${name}` : 'Resume'}>
      <Group title="Design">
        <ChoiceGrid value={template} onChange={setTemplate} options={DESIGNS} />
      </Group>

      <Group title="Photo">
        <p className="caption">Optional. Many jobs do not need one. The photo is not saved when you leave.</p>
        <PhotoPicker photo={photo} onPick={(file) => void fileToDataUri(file).then(setPhoto)} onRemove={() => setPhoto(null)} />
      </Group>

      <Group title="About you">
        <TextField label="Full name" value={data.name} onChange={set('name')} />
        <TextField label="Job title" value={data.title} onChange={set('title')} placeholder="Accounts executive" />
        <div className="row">
          <TextField label="Phone" type="tel" value={data.phone} onChange={set('phone')} placeholder="98765 43210" />
          <TextField label="Email" type="email" value={data.email} onChange={set('email')} />
        </div>
        <TextField label="City" value={data.city} onChange={set('city')} placeholder="Pune" />
        <TextField label="Profile" value={data.summary} onChange={set('summary')} multiline rows={3} placeholder="Two or three lines about what you do best." />
      </Group>

      <Group title="Experience">
        {experience.map((job, index) => (
          <div key={index} className="ps-block">
            <TextField label="Role" value={job.role} onChange={setJob(index, 'role')} />
            <TextField label="Company" value={job.company} onChange={setJob(index, 'company')} />
            <div className="row">
              <TextField label="From" value={job.from} onChange={setJob(index, 'from')} placeholder="2021" />
              <TextField label="To" value={job.to} onChange={setJob(index, 'to')} placeholder="Present" />
            </div>
            <TextField label="What you did" hint="one point per line" value={job.points} onChange={setJob(index, 'points')} multiline rows={3} />
            {experience.length > 1 ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setData((current) => ({ ...current, experience: current.experience.filter((_, i) => i !== index) }))}>
                <Trash2 size={16} /> Remove this job
              </button>
            ) : null}
          </div>
        ))}
        {experience.length < MAX_ROWS ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setData((current) => ({ ...current, experience: [...experience, { ...EMPTY_JOB }] }))}>
            <Plus size={18} /> Add a job
          </button>
        ) : null}
      </Group>

      <Group title="Education">
        {education.map((school, index) => (
          <div key={index} className="ps-block">
            <TextField label="Course" value={school.course} onChange={setSchool(index, 'course')} placeholder="B.Com" />
            <TextField label="College / school" value={school.school} onChange={setSchool(index, 'school')} />
            <div className="row">
              <TextField label="Year" value={school.year} onChange={setSchool(index, 'year')} placeholder="2020" />
              <TextField label="Marks" value={school.score} onChange={setSchool(index, 'score')} placeholder="72%" />
            </div>
            {education.length > 1 ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setData((current) => ({ ...current, education: current.education.filter((_, i) => i !== index) }))}>
                <Trash2 size={16} /> Remove this course
              </button>
            ) : null}
          </div>
        ))}
        {education.length < MAX_ROWS ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setData((current) => ({ ...current, education: [...education, { ...EMPTY_SCHOOL }] }))}>
            <Plus size={18} /> Add a course
          </button>
        ) : null}
      </Group>

      <Group title="Skills & languages">
        <TextField label="Skills" hint="separate with commas" value={data.skills} onChange={set('skills')} multiline rows={3} placeholder="Tally, Excel, GST filing" />
        <TextField label="Languages" value={data.languages} onChange={set('languages')} placeholder="Hindi, English, Marathi" />
      </Group>

      <ClearButton
        question="Clear the resume? Every field and the photo will be emptied."
        onClear={() => {
          setData(EMPTY_RESUME);
          setPhoto(null);
        }}
      />
    </EditorPage>
  );
}
