import { useState } from 'react';
import { Images } from '~/components/icons/glyph';

import { COLLAGE_LAYOUTS, collageHtml, type CollageGap, type CollageLayout } from '@/lib/printables/collage';
import { ChoiceGrid, EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';

import { DropZone, ThumbList, isImageFile, readImage, type LoadedImage } from './shared';

const MAX_PHOTOS = 9;

const GAPS: { value: CollageGap; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'small', label: 'Small' },
  { value: 'large', label: 'Large' },
];

function layoutFor(count: number): CollageLayout {
  if (count <= 2) return '2';
  if (count === 3) return '3';
  if (count === 4) return '4';
  if (count <= 6) return '6';
  return '9';
}

export function Collage() {
  const [photos, setPhotos] = useState<LoadedImage[]>([]);
  const [layout, setLayout] = useState<CollageLayout>('4');
  const [gap, setGap] = useStoredState<CollageGap>('collage.gap', 'small');
  const [border, setBorder] = useStoredState<boolean>('collage.border', false);
  const [caption, setCaption] = useState('');

  const slots = COLLAGE_LAYOUTS.find((item) => item.value === layout)?.slots ?? 4;
  const shown = Math.min(photos.length, slots);

  async function addPhotos(files: File[]) {
    const room = MAX_PHOTOS - photos.length;
    const images = files.filter(isImageFile).slice(0, Math.max(0, room));
    if (images.length === 0) return;
    const loaded = await Promise.all(images.map(readImage));
    if (photos.length === 0) setLayout(layoutFor(loaded.length));
    setPhotos((current) => [...current, ...loaded].slice(0, MAX_PHOTOS));
  }

  // Only embed the photos this layout shows.
  const html = collageHtml({ layout, gap, border, caption, dataUris: photos.slice(0, slots).map((photo) => photo.uri) });

  return (
    <EditorPage
      title="Photo collage"
      caption="Put up to 9 photos on one A4 sheet."
      html={html}
      fileName={caption.trim() || 'Photo collage'}
      kind="image"
      canPrint={photos.length > 0}
      emptyHint="Pick photos to see the collage.">
      {photos.length === 0 ? (
        <DropZone
          accept="image/*"
          multiple
          onFiles={(files) => void addPhotos(files)}
          icon={<Images size={28} />}
          title="Pick photos"
          hint="Choose up to 9, or drop them here."
        />
      ) : (
        <Group title={`Photos (${photos.length} of ${MAX_PHOTOS})`}>
          <ThumbList
            items={photos}
            canAdd={photos.length < MAX_PHOTOS}
            onAdd={(files) => void addPhotos(files)}
            onRemove={(index) => setPhotos((current) => current.filter((_, i) => i !== index))}
          />
          <p className="caption">
            {photos.length > slots
              ? `This layout shows the first ${slots} of your ${photos.length} photos.`
              : `${shown} ${shown === 1 ? 'photo' : 'photos'} on one A4.`}
          </p>
        </Group>
      )}

      <Group title="Layout">
        <ChoiceGrid value={layout} onChange={setLayout} options={COLLAGE_LAYOUTS.map(({ value, label, hint }) => ({ value, label, hint }))} />
        <Segmented label="Space between photos" value={gap} options={GAPS} onChange={setGap} />
        <Toggle label="Black line around each photo" checked={border} onChange={setBorder} />
      </Group>

      <Group title="Caption">
        <TextField
          label="Printed along the bottom"
          hint="leave empty for none"
          value={caption}
          onChange={(value) => setCaption(value.slice(0, 60))}
          placeholder="e.g. Goa trip 2026"
        />
      </Group>
    </EditorPage>
  );
}
