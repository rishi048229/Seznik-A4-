import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { FOLDERS, folderTotals, kindOfFile, pickFiles, sizeText, type CloudFile, type FileKind, type FileSort } from '@/lib/cloud-files';
import { fileGlyph } from '@/lib/convert/file-glyph';
import { planAllows } from '@/lib/plan';
import { FileIcon } from '~/components/FileIcon';
import { StoryIcon } from '~/components/icons/story/StoryIcon';
import { ArrowLeft, Check, Cloud, Download, ExternalLink, FilePenLine, LoaderCircle, Pencil, Plus, Printer, Search, Trash2, X } from '~/components/icons/glyph';
import { PageHead } from '~/components/ui';
import { cloudFiles, cloudSpace, openFromCloud, saveToCloud, useCloudFiles } from '~/lib/cloud-files';
import { confirm, prompt, showError, toast } from '~/lib/dialog';
import { handFile } from '~/lib/hand-file';
import { useAccountUser } from '~/lib/sync/status';
import './files.css';

/** The tool that prints each kind here. Kinds without one can still be downloaded. */
const PRINT_WITH: Partial<Record<ReturnType<typeof fileGlyph>, string>> = {
  filePdf: '/print', fileJpg: '/print', fileTxt: '/print', fileWord: '/pdf/word', fileExcel: '/pdf/sheet', fileCsv: '/pdf/sheet', filePpt: '/pdf/pptx', fileHtml: '/pdf/html',
};
function printPath(file: CloudFile): string | undefined {
  // The Word and slides tools read the new formats only; other endings have a tool of their own.
  if (/\.(odt|rtf)$/i.test(file.name)) return `/pdf/${file.name.slice(-3).toLowerCase()}`;
  if (/\.svg$/i.test(file.name)) return '/pdf/svg';
  if (/\.(doc|dotx?|ppt|odp|heic|heif)$/i.test(file.name)) return undefined;
  return PRINT_WITH[fileGlyph(file.name, file.type)];
}
const countText = ({ count, bytes }: { count: number; bytes: number }) => (count ? `${count} ${count === 1 ? 'file' : 'files'} · ${sizeText(bytes)}` : 'Empty');
const day = (at: number) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** /files: the person's own files in their Plus account. The list syncs; a file downloads when it is opened. */
export function CloudFiles() {
  const user = useAccountUser();
  return (
    <div className="fl-page">
      <PageHead title="Cloud files" caption="Your PDFs, documents and photos, on every device." />
      {planAllows(user?.plan, 'cloud_sync') ? <Files /> : <Locked signedIn={!!user} />}
    </div>
  );
}

const SAMPLES = ['Notice.pdf', 'Letter.docx', 'Accounts.xlsx', 'Photo.jpg'];

function Locked({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="fl-empty">
      <Samples />
      <h2>Cloud files come with Plus</h2>
      <p>Keep PDFs, Word, Excel and photos in your account and print them from your phone or any computer. On the Free plan your work stays on this device.</p>
      <Link to={signedIn ? '/account/plus' : '/auth'} className="btn btn-primary">
        {signedIn ? 'See Plus' : 'Sign in'}
      </Link>
    </div>
  );
}

const Samples = () => (
  <div className="fl-samples" aria-hidden>
    {SAMPLES.map((name) => (
      <FileIcon key={name} name={name} size={64} />
    ))}
  </div>
);

function Files() {
  const files = useCloudFiles();
  // The open folder is in the address, so Back leaves it and it can be linked to.
  const [params, setParams] = useSearchParams();
  const folder = FOLDERS.find((f) => f.id === params.get('folder'));
  const go = (id: FileKind | null) => {
    setWords('');
    setParams(id ? { folder: id } : {});
  };
  const [sort, setSort] = useState<FileSort>('new');
  const [words, setWords] = useState('');
  const typed = useDeferredValue(words);
  const [openId, setOpenId] = useState<string | null>(null);
  const [sending, setSending] = useState<{ name: string; done: number; total: number } | null>(null);
  const [over, setOver] = useState(false);
  const [space, setSpace] = useState<{ used: number; quota: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const busy = useRef(false);

  // Asked again after each change: the server knows what is really stored.
  const count = files.length;
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => void cloudSpace().then((s) => alive && setSpace(s), () => undefined), count ? 6500 : 0);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [count]);

  const add = useCallback(async (list: File[]) => {
    if (!list.length) return;
    if (busy.current) return void toast({ message: 'Wait for the files being added now to finish.' });
    busy.current = true;
    let saved = 0;
    const into = new Set<FileKind>();
    for (const [index, file] of list.entries()) {
      setSending({ name: file.name, done: index, total: list.length });
      try {
        into.add(kindOfFile(await saveToCloud(file)));
        saved += 1;
      } catch (error) {
        showError(`Could not add ${file.name}`, error, 'Check the internet and try again.');
      }
    }
    setSending(null);
    busy.current = false;
    if (!saved) return;
    const where = into.size === 1 ? FOLDERS.find((f) => into.has(f.id)) : undefined;
    toast({ message: `${saved === 1 ? 'File' : `${saved} files`} added${where ? ` to ${where.label}` : ' to your folders'}`, tone: 'success' });
  }, []);

  const totals = folderTotals(files);
  const searching = typed.trim() !== '';
  const found = pickFiles(files, folder?.id ?? 'all', typed, folder || searching ? sort : 'new');
  const shown = folder || searching ? found : found.slice(0, 10);
  const open = files.find((file) => file.id === openId);

  return (
    <div
      className={`fl${over ? ' is-over' : ''}`}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void add(Array.from(e.dataTransfer.files));
      }}>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          e.target.value = '';
          void add(list);
        }}
      />
      <div className="fl-bar">
        <button type="button" className="btn btn-primary" disabled={!!sending} onClick={() => input.current?.click()}>
          <Plus size={18} /> Add files
        </button>
        {files.length ? (
          <label className="fl-search">
            <Search size={17} />
            <input type="text" value={words} onChange={(e) => setWords(e.target.value)} placeholder={folder ? `Search in ${folder.label}` : 'Search all folders'} aria-label="Search your files" />
          </label>
        ) : null}
        {space ? <Space {...space} /> : null}
      </div>

      {sending ? (
        <div className="fl-sending" role="status">
          <LoaderCircle size={18} className="fl-spin" />
          <span>
            Adding {sending.name}
            {sending.total > 1 ? ` (${sending.done + 1} of ${sending.total})` : ''}
          </span>
        </div>
      ) : null}

      {files.length ? (
        <>
          {folder || searching ? (
            <div className="fl-tools">
              {folder ? (
                <>
                  <button type="button" className="fl-back" onClick={() => go(null)}>
                    <ArrowLeft size={18} /> All folders
                  </button>
                  <StoryIcon name={`folder-${folder.tag}`} size={44} />
                  <h2>
                    {folder.label} <small>{countText(totals[folder.id])}</small>
                  </h2>
                </>
              ) : (
                <h2>Found in all folders</h2>
              )}
              <select value={sort} onChange={(e) => setSort(e.target.value as FileSort)} aria-label="Sort by">
                <option value="new">Newest first</option>
                <option value="name">By name</option>
                <option value="size">Largest first</option>
              </select>
            </div>
          ) : (
            <>
              <ul className="fl-folders">
                {FOLDERS.map((f) => (
                  <li key={f.id}>
                    <button type="button" className="fl-folder" onClick={() => go(f.id)}>
                      <StoryIcon name={`folder-${f.tag}`} size={72} />
                      <span>
                        <b>{f.label}</b>
                        <small>{countText(totals[f.id])}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <h2 className="fl-lately">Added lately</h2>
            </>
          )}
          {shown.length ? (
            <ul className="fl-grid">
              {shown.map((file) => (
                <li key={file.id}>
                  <button type="button" className="fl-card" onClick={() => setOpenId(file.id)} title={file.name}>
                    <span className="fl-art">{file.thumb ? <img src={`data:image/jpeg;base64,${file.thumb}`} alt="" /> : <FileIcon name={file.name} type={file.type} size={84} />}</span>
                    <b>{file.name}</b>
                    <small>
                      {sizeText(file.size)} · {day(file.addedAt)}
                    </small>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="fl-none">{searching ? `No file called “${typed}”.` : `Nothing here yet. ${folder?.id === 'other' ? 'Text, ZIP and other files' : folder?.id === 'photo' ? 'Photos' : `${folder?.label} files`} you add are kept in this folder.`}</p>
          )}
        </>
      ) : sending ? null : (
        <button type="button" className="fl-empty is-drop" onClick={() => input.current?.click()}>
          <Samples />
          <h2>Add your first file</h2>
          <p>Drop files here or click to choose. PDF, Word, Excel, PowerPoint, photos and more, up to 16 MB each.</p>
        </button>
      )}
      {open ? <Details key={open.id} file={open} onClose={() => setOpenId(null)} /> : null}
    </div>
  );
}

function Space({ used, quota }: { used: number; quota: number }) {
  const share = quota ? Math.min(1, used / quota) : 0;
  return (
    <div className="fl-space" title="Everything in your account counts: files, bills, designs and photos">
      <Cloud size={18} />
      <span>
        <b>{sizeText(used)}</b> of {sizeText(quota)}
      </span>
      <i>
        <em style={{ width: `${Math.max(share * 100, used ? 2 : 0)}%` }} />
      </i>
    </div>
  );
}

/** One file: a large look at it and everything that can be done with it. */
function Details({ file, onClose }: { file: CloudFile; onClose: () => void }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const print = printPath(file);
  const pdf = kindOfFile(file) === 'pdf';

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab') return;
      const stops = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled)');
      if (!stops?.length) return;
      const [first, last] = [stops[0], stops[stops.length - 1]];
      if (e.shiftKey ? document.activeElement === first || document.activeElement === panel.current : document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, [onClose]);

  async function withFile(what: string, use: (got: File) => void) {
    setBusy(what);
    try {
      use(await openFromCloud(file));
    } catch (error) {
      showError('Could not open the file', error, 'Check the internet and try again.');
    }
    setBusy(null);
  }
  const go = (what: string, path: string) =>
    void withFile(what, (got) => {
      handFile(got, path);
      void navigate(path);
    });
  const save = (got: File) => {
    const url = URL.createObjectURL(got);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const look = (got: File) => {
    const url = URL.createObjectURL(got);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 120_000);
  };
  async function rename() {
    onClose();
    const typed = await prompt({ title: 'Rename file', initialValue: file.name.replace(/\.[a-z0-9]{1,5}$/i, ''), maxLength: 120, confirmLabel: 'Rename' });
    if (typed?.trim()) await cloudFiles.rename(file.id, typed);
  }
  async function remove() {
    onClose();
    if (!(await confirm({ title: `Delete ${file.name}?`, message: 'It is removed from your account and all your devices. This cannot be undone.', confirmLabel: 'Delete', tone: 'danger' }))) return;
    await cloudFiles.remove(file.id);
    toast({ message: 'File deleted', tone: 'success' });
  }
  const icon = (what: string, shown: React.ReactNode) => (busy === what ? <LoaderCircle size={18} className="fl-spin" /> : shown);
  // Only kinds a browser shows safely as a picture or in its PDF viewer open in a tab.
  const viewable = pdf || (kindOfFile(file) === 'photo' && /\.(jpe?g|png|webp|gif)$/i.test(file.name));

  return (
    <div className="fl-scrim" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} className="fl-details" role="dialog" aria-modal="true" aria-label={file.name} tabIndex={-1}>
        <button type="button" className="fl-close" onClick={onClose} aria-label="Close">
          <X size={19} />
        </button>
        <div className="fl-look">{file.thumb ? <img src={`data:image/jpeg;base64,${file.thumb}`} alt="" /> : <FileIcon name={file.name} type={file.type} size={132} />}</div>
        <h2>{file.name}</h2>
        <p>
          {sizeText(file.size)} · added {day(file.addedAt)}
        </p>
        <div className="fl-acts">
          {print ? (
            <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => go('print', print)}>
              {icon('print', <Printer size={18} />)} Print
            </button>
          ) : null}
          <button type="button" className={`btn ${print ? 'btn-ghost' : 'btn-primary'}`} disabled={!!busy} onClick={() => void withFile('save', save)}>
            {icon('save', <Download size={18} />)} Download
          </button>
          {pdf ? (
            <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => go('edit', '/pdf/edit')}>
              {icon('edit', <FilePenLine size={18} />)} Edit PDF
            </button>
          ) : null}
          {viewable ? (
            <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => void withFile('look', look)}>
              {icon('look', <ExternalLink size={18} />)} Open
            </button>
          ) : null}
          <button type="button" className="btn btn-ghost" disabled={!!busy} onClick={() => void rename()}>
            <Pencil size={18} /> Rename
          </button>
          <button type="button" className="btn btn-ghost fl-danger" disabled={!!busy} onClick={() => void remove()}>
            <Trash2 size={18} /> Delete
          </button>
        </div>
        <p className="fl-safe">
          <Check size={15} /> In your account, on every device you sign in on
        </p>
      </div>
    </div>
  );
}
