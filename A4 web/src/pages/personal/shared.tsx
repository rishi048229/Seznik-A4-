import type { PhotoEdit } from '@/lib/photo-edit';
import { useRef, useState, type ReactNode } from 'react';
import { Pencil, Plus, Trash2, X } from '~/components/icons/glyph';

import { PhotoInput } from '~/components/ui';
import { fileToDataUri, imageSize } from '~/lib/print';
import { confirm } from '~/lib/dialog';
import { useHandedFile } from '~/lib/hand-file';

import './personal.css';
import { StoryBox } from '~/components/icons/story/StoryIcon';

/** A picked image, read into memory. Never saved to localStorage (too big). */
export type LoadedImage = { uri: string; name: string; width: number; height: number; /** The photo editor changed it: the untouched picture and what was done. */ edited?: { from: string; edit: PhotoEdit } };

export async function readImage(file: File): Promise<LoadedImage> {
  const uri = await fileToDataUri(file);
  const size = await imageSize(uri);
  return { uri, name: file.name, width: size.width || 1, height: size.height || 1 };
}

export function isImageFile(file: File) {
  return file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic)$/i.test(file.name);
}

/** One optional photo with a thumbnail, Add/Change and Remove. */
export function PhotoPicker({
  photo,
  onPick,
  onRemove,
  square,
  addLabel = 'Add photo',
}: {
  photo: string | null;
  onPick: (file: File) => void;
  onRemove: () => void;
  square?: boolean;
  addLabel?: string;
}) {
  return (
    <div className="ps-photo-row">
      {photo ? <img className={`ps-thumb${square ? ' square' : ''}`} src={photo} alt="Chosen photo" /> : null}
      <div className="ps-photo-buttons">
        <PhotoInput label={photo ? 'Change photo' : addLabel} onPick={([file]) => onPick(file)} />
        {photo ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onRemove}>
            <Trash2 size={16} /> Remove
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** A big dashed area to click or drop files onto. */
export function DropZone({
  accept,
  multiple,
  onFiles,
  icon,
  title,
  hint,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  icon: ReactNode;
  title: string;
  hint?: string;
}) {
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useHandedFile(onFiles);
  return (
    <div
      role="button"
      tabIndex={0}
      className={`ps-drop${over ? ' over' : ''}`}
      onClick={() => input.current?.click()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          input.current?.click();
        }
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const files = Array.from(event.dataTransfer.files ?? []);
        if (files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}>
      <StoryBox className="ps-drop-icon">{icon}</StoryBox>
      <b>{title}</b>
      {hint ? <span className="small">{hint}</span> : null}
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
    </div>
  );
}

/** Square thumbnails with numbers and a remove button, plus an "Add" tile. */
export function ThumbList({
  items,
  onRemove,
  onEdit,
  onAdd,
  canAdd,
  accept = 'image/*',
}: {
  items: { uri: string; name: string }[];
  onRemove: (index: number) => void;
  /** Adds an Edit button to each photo. */
  onEdit?: (index: number) => void;
  onAdd: (files: File[]) => void;
  canAdd: boolean;
  accept?: string;
}) {
  return (
    <div className="ps-thumbs">
      {items.map((item, index) => (
        <div key={`${index}-${item.name}`} className="ps-thumbs-item" title={item.name}>
          <img src={item.uri} alt={item.name} />
          <span className="ps-num">{index + 1}</span>
          <button type="button" className="ps-remove" aria-label={`Remove photo ${index + 1}`} onClick={() => onRemove(index)}>
            <X size={14} />
          </button>
          {onEdit ? (
            <button type="button" className="ps-edit" aria-label={`Edit photo ${index + 1}`} onClick={() => onEdit(index)}>
              <Pencil size={14} /> Edit
            </button>
          ) : null}
        </div>
      ))}
      {canAdd ? (
        <label className="ps-thumbs-add">
          <Plus size={22} />
          Add
          <input
            type="file"
            accept={accept}
            multiple
            hidden
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              if (files.length) onAdd(files);
            }}
          />
        </label>
      ) : null}
    </div>
  );
}

/** Ask before wiping a form. */
export function ClearButton({ label = 'Clear everything', question, onClear }: { label?: string; question: string; onClear: () => void }) {
  return (
    <button
      type="button"
      className="btn btn-ghost ps-danger"
      onClick={() => {
        void confirm({ title: question, confirmLabel: label, cancelLabel: 'Keep', tone: 'danger' }).then((yes) => {
          if (yes) onClear();
        });
      }}>
      <Trash2 size={16} /> {label}
    </button>
  );
}
