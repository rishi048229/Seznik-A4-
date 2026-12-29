import { useState } from 'react';
import { X } from '~/components/icons/glyph';

import { nameStickersHtml, type StickerCount, type StickerFrame } from '@/lib/printables/kids';
import { ChoiceGrid, EditorPage, Group, PhotoInput, Segmented, TextField, useStoredState, useToast } from '~/components/ui';
import { fileToDataUri } from '~/lib/print';

import './kids.css';

const COUNT_OPTIONS: { value: StickerCount; label: string }[] = [
  { value: 8, label: '8 · Big' },
  { value: 12, label: '12 · Medium' },
  { value: 21, label: '21 · Small' },
];

const FRAME_OPTIONS: { value: StickerFrame; label: string; hint: string }[] = [
  { value: 'stars', label: 'Stars', hint: '★' },
  { value: 'rocket', label: 'Rocket', hint: 'Space' },
  { value: 'flower', label: 'Flower', hint: 'Garden' },
  { value: 'plain', label: 'Plain', hint: 'Simple' },
];

const SUBJECTS = ['English', 'Hindi', 'Maths', 'EVS', 'Science', 'Social Studies', 'Computer', 'GK', 'Drawing', 'Sanskrit'];

type Details = { name: string; className: string; section: string; rollNo: string; school: string; subjects: string[]; count: StickerCount; frame: StickerFrame };

const INITIAL: Details = { name: '', className: '', section: '', rollNo: '', school: '', subjects: [], count: 12, frame: 'stars' };

export function Stickers() {
  const [details, setDetails] = useStoredState<Details>('kids.stickers', INITIAL);
  // Photos stay out of localStorage: they are big and easy to pick again.
  const [photo, setPhoto] = useState<string | null>(null);
  const [toast, setToast] = useToast();

  const set = <K extends keyof Details>(key: K) => (value: Details[K]) => setDetails((previous) => ({ ...previous, [key]: value }));

  function toggleSubject(subject: string) {
    setDetails((previous) => ({
      ...previous,
      subjects: previous.subjects.includes(subject) ? previous.subjects.filter((item) => item !== subject) : [...previous.subjects, subject],
    }));
  }

  async function addPhoto(file: File) {
    try {
      setPhoto(await fileToDataUri(file));
    } catch {
      setToast('Could not read that photo. Try another one.');
    }
  }

  const name = details.name.trim();
  const html = nameStickersHtml({ ...details, photo });

  return (
    <EditorPage
      title="Name stickers"
      caption="Labels for notebooks and books. Print on sticker paper, or on plain paper and stick with tape."
      back="/kids"
      html={html}
      fileName={name ? `${name} name stickers` : 'Name stickers'}
      kind="label"
      canPrint={Boolean(name)}
      emptyHint="Type your child's name to see the stickers.">
      <Group title="Child">
        <TextField label="Name" value={details.name} onChange={set('name')} placeholder="Aarav Sharma" />
        <div className="row-3">
          <TextField label="Class" value={details.className} onChange={set('className')} placeholder="3" />
          <TextField label="Section" value={details.section} onChange={set('section')} placeholder="B" />
          <TextField label="Roll no." value={details.rollNo} onChange={set('rollNo')} placeholder="14" />
        </div>
        <TextField label="School" value={details.school} onChange={set('school')} placeholder="School name" />
      </Group>

      <Group title="Subjects">
        <div className="chip-row">
          {SUBJECTS.map((subject) => (
            <button key={subject} type="button" className="chip" aria-pressed={details.subjects.includes(subject)} onClick={() => toggleSubject(subject)}>
              {subject}
            </button>
          ))}
        </div>
        <p className="caption">
          {details.subjects.length ? 'Each sticker gets the next subject in turn.' : 'None picked: every sticker gets a blank subject line to write on.'}
        </p>
      </Group>

      <Group title="Look">
        <Segmented label="Stickers per page" value={details.count} options={COUNT_OPTIONS} onChange={set('count')} />
        <ChoiceGrid label="Frame" value={details.frame} options={FRAME_OPTIONS} onChange={set('frame')} />
      </Group>

      <Group title="Photo">
        <p className="caption">Optional. A small round photo on each sticker, in black and white.</p>
        {photo ? (
          <div className="photo-row">
            <img className="photo-thumb" src={photo} alt="Sticker photo" />
            <div className="grow">
              <PhotoInput label="Change photo" onPick={([file]) => void addPhoto(file)} />
            </div>
            <button type="button" className="icon-btn" aria-label="Remove photo" onClick={() => setPhoto(null)}>
              <X size={20} />
            </button>
          </div>
        ) : (
          <PhotoInput label="Add a photo" onPick={([file]) => void addPhoto(file)} />
        )}
      </Group>
      {toast}
    </EditorPage>
  );
}
