import { useMemo, useState } from 'react';
import { X } from '~/components/icons/glyph';

import { colouringPageHtml } from '@/lib/printables/kids';
import { makeStencilMask } from '@/lib/tattoos/stencil-core';
import { EditorPage, Group, PhotoInput, Segmented, TextField, useStoredState, useToast } from '~/components/ui';
import { fileToDataUri } from '~/lib/print';
import { canvasPixels, loadImage, maskToCanvas, toCanvas } from '~/lib/stencil';

import './kids.css';

type Look = 'outline' | 'lines' | 'asis';

/** A photo becomes outlines to colour in (the stencil maker's shared line drawing); ready line art can print as it is. */
export function Colouring() {
  const [image, setImage] = useState<string | null>(null);
  const [pixels, setPixels] = useState<ReturnType<typeof canvasPixels> | null>(null);
  const [look, setLook] = useState<Look>('outline');
  const [detail, setDetail] = useState(3);
  const [thickness, setThickness] = useState(3);
  const [title, setTitle] = useStoredState('kids.colouring.title', '');
  const [toast, setToast] = useToast();

  async function pick(file: File) {
    try {
      const uri = await fileToDataUri(file);
      const picture = await loadImage(uri);
      setPixels(canvasPixels(toCanvas(picture, 1500, '#fff')));
      setImage(uri);
    } catch {
      setToast('Could not read that picture. Try another one.');
    }
  }

  const page = useMemo(() => {
    if (!pixels || look === 'asis') return image;
    return maskToCanvas(makeStencilMask(pixels, { mode: look, detail, thickness, clean: true, threshold: 50, invert: false })).toDataURL('image/png');
  }, [image, pixels, look, detail, thickness]);

  return (
    <EditorPage
      title="Colouring page"
      caption="Turn a photo into outlines to colour in, on a full A4 page with a big title and name and date lines."
      back="/kids"
      html={colouringPageHtml(page ?? '', title)}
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
        <p className="caption">Clear photos with one big subject and a plain background work best.</p>
      </Group>
      <Group title="Lines">
        <Segmented<Look>
          value={look}
          onChange={setLook}
          options={[
            { value: 'outline', label: 'Outlines' },
            { value: 'lines', label: 'Fine lines' },
            { value: 'asis', label: 'As it is' },
          ]}
        />
        {look === 'asis' ? (
          <p className="caption">For pictures that are already black outlines on white.</p>
        ) : (
          <>
            <Segmented<number> label="Detail" value={detail} onChange={setDetail} options={[1, 2, 3, 4, 5]} />
            <Segmented<number> label="Line thickness" value={thickness} onChange={setThickness} options={[1, 2, 3, 4, 5]} />
            <p className="caption">More detail keeps the small lines. Thicker lines are easier for little hands to colour.</p>
          </>
        )}
      </Group>
      <Group title="Title">
        <TextField label="Title" hint="optional" value={title} onChange={setTitle} placeholder="My pet Bruno" />
        <p className="caption">Prints in big outlined letters at the top. Name and date lines go at the bottom.</p>
      </Group>
      {toast}
    </EditorPage>
  );
}
