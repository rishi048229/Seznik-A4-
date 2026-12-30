import { useEffect, useRef, useState } from 'react';

import type { CloudFile } from '@/lib/cloud-files';
import { FOLDER_COLORS, FOLDER_COLOR_NAMES, folderNameProblem, MAX_FOLDER_NAME, type Folder, type FolderColor } from '@/lib/cloud-folders';
import { Check, Trash2 } from '~/components/icons/glyph';
import { confirm, showError, toast } from '~/lib/dialog';
import { cloudFolders } from '~/lib/cloud-files';
import { CloudFolder } from './CloudFolder';

/** Makes a folder (no `folder`) or changes the name and colour of one, with a look at the result. */
export function FolderEditor({ folder, folders, files, onClose }: { folder?: Folder; folders: Folder[]; files: CloudFile[]; onClose: (saved?: string) => void }) {
  const [name, setName] = useState(folder?.label ?? '');
  const [color, setColor] = useState<FolderColor>(folder?.color ?? 'green');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDialogElement>(null);
  const problem = folderNameProblem(name, folders, folder?.id);

  useEffect(() => box.current?.showModal(), []);

  async function save() {
    setTried(true);
    if (problem || busy) return;
    setBusy(true);
    try {
      onClose(await cloudFolders.save({ id: folder?.id, name, color }));
    } catch (error) {
      showError('Could not save the folder', error, 'Try again.');
      setBusy(false);
    }
  }
  async function remove() {
    if (!folder) return;
    onClose();
    const yes = await confirm({ title: `Delete the folder ${folder.label}?`, message: 'Its files are kept. They go back to the folder of their kind, like Photos or PDF.', confirmLabel: 'Delete folder', tone: 'danger' });
    if (!yes) return;
    await cloudFolders.remove(folder.id);
    toast({ message: 'Folder deleted. Its files are kept.', tone: 'success' });
  }

  return (
    <dialog
      ref={box}
      className="fe"
      aria-label={folder ? 'Edit folder' : 'New folder'}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="fe-in"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}>
        <div className="fe-look">
          <CloudFolder folder={{ label: name.trim() || 'New folder', color, note: folder?.note }} files={files} count={files.length} open />
        </div>
        <h2>{folder ? 'Edit folder' : 'New folder'}</h2>
        <label className="fe-name">
          <span>Name</span>
          <input type="text" autoFocus value={name} maxLength={MAX_FOLDER_NAME} placeholder="Court papers, Class 7, Bills…" onChange={(e) => setName(e.target.value)} aria-invalid={tried && !!problem} aria-describedby="fe-problem" />
          <small id="fe-problem" role="status">{tried || name ? problem : ''}</small>
        </label>
        <div className="fe-colors" role="radiogroup" aria-label="Colour">
          {FOLDER_COLOR_NAMES.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={c === color} aria-label={FOLDER_COLORS[c].label} title={FOLDER_COLORS[c].label} style={{ background: `linear-gradient(180deg, ${FOLDER_COLORS[c].front.join(', ')})` }} onClick={() => setColor(c)}>
              {c === color ? <Check size={18} /> : null}
            </button>
          ))}
        </div>
        <div className="fe-acts">
          {folder?.own ? (
            <button type="button" className="btn btn-ghost fl-danger" onClick={() => void remove()}>
              <Trash2 size={18} /> Delete
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={() => onClose()}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {folder ? 'Save' : 'Create'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
