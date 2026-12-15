import { useState } from 'react';
import { X } from 'lucide-react';

import { colouringPageHtml } from '@/lib/printables/kids';
import { EditorPage, Group, PhotoInput, TextField, useStoredState, useToast } from '~/components/ui';
import { fileToDataUri } from '~/lib/print';

import './kids.css';

/**
 * The phone draws the outlines on the device (a native stencil module). The web has no such step,
 * so this places the picked picture as it is: line art, cartoon outlines or a printed colouring sheet work best.
 */
export function Colouring() {
  const [image, setImage] = useState<string | null>(null);
  const [title, setTitle] = useStoredState('kids.colouring.title', '');
  const [toast, setToast] = useToast();

  async function pick(file: File) {
    try {
      setImage(await fileToDataUri(file));
    } catch {
      setToast('Could not read that picture. Try another one.');
    }
  }

  return (
    <EditorPage
      title="Colouring page"
      caption="Put a line drawing or cartoon outline on a full A4 page, with a big title and name and date lines."
      back="/kids"
      html={colouringPageHtml(image ?? '', title)}
      fileName={title.trim() || 'Colouring page'}
      kind="template"
      canPrint={Boolean(image)}
      emptyHint="Add a picture to see the page.">
      <Group title="Picture">
        {image ? (
          <div className="photo-row">
            <img className="photo-thumb square" src={image} alt="Picked picture" />
            <div className="grow">
              <PhotoInput label="Change picture" onPick={([file]) => void pick(file)} />
            </div>
            <button type="button" className="icon-btn" aria-label="Remove picture" onClick={() => setImage(null)}>
              <X size={20} />
            </button>
          </div>
        ) : (
          <PhotoInput label="Add a picture" onPick={([file]) => void pick(file)} />
        )}
        <p className="caption">
          Black outlines on white print best. The picture prints as it is, so a colour photo comes out in black and grey. To turn a photo into
          outlines, use the A4 app on your phone.
        </p>
      </Group>
      <Group title="Title">
        <TextField label="Title" hint="optional" value={title} onChange={setTitle} placeholder="My pet Bruno" />
        <p className="caption">Prints in big outlined letters at the top. Name and date lines go at the bottom.</p>
      </Group>
      {toast}
    </EditorPage>
  );
}
