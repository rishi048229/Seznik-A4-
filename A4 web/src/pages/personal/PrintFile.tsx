import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Morph, ExternalLink, FilePdf, FileTxt, Image as ImageIcon, Pencil, Printer, Upload } from '~/components/icons/glyph';
import { useSearchParams } from 'react-router';

import { wrapPrintHtml } from '@/lib/documents/html';
import { EditorPage, Group, PageHead, PrintBar, Segmented, Toggle, useStoredState, useToast } from '~/components/ui';

import { imagesHtml, textFileHtml, type ImageFit, type PerPage, type TextSize } from './printFileHtml';
import { ClearButton, DropZone, ThumbList, isImageFile, readImage, type LoadedImage } from './shared';
import { StoryBox } from '~/components/icons/story/StoryIcon';

const PhotoEditor = lazy(() => import('~/components/photo-editor/PhotoEditor').then((m) => ({ default: m.PhotoEditor })));
const MAX_IMAGES = 60;
const ANY_FILE = 'application/pdf,image/*,text/*,.txt,.csv,.md,.json,.log,.html,.htm,.xml';
const EMPTY_HTML = wrapPrintHtml('');

type Pdf = { url: string; name: string; size: number };
type TextDoc = { name: string; content: string };

function isPdf(file: File) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

function isText(file: File) {
  return file.type.startsWith('text/') || /\.(txt|csv|md|json|log|html?|xml)$/i.test(file.name);
}

function sizeLabel(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * The web version of the home "PDF & docs" and "Photo" buttons. Photos are laid out on A4 here;
 * PDFs are printed by the browser's own PDF viewer; text files print as plain text.
 */
export function PrintFile() {
  const [params, setParams] = useSearchParams();
  const photoFirst = params.get('photo') === '1';
  const fromWhatsApp = params.get('from') === 'whatsapp';

  const [images, setImages] = useState<LoadedImage[]>([]);
  /** The photo open in the editor. */
  const [editing, setEditing] = useState<number | null>(null);
  const [pdf, setPdf] = useState<Pdf | null>(null);
  const [text, setText] = useState<TextDoc | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [perPage, setPerPage] = useStoredState<PerPage>('printfile.perPage', '1');
  const [fit, setFit] = useStoredState<ImageFit>('printfile.fit', 'fit');
  const [turn, setTurn] = useStoredState<boolean>('printfile.turn', true);
  const [textSize, setTextSize] = useStoredState<TextSize>('printfile.textSize', 'normal');
  const [mono, setMono] = useStoredState<boolean>('printfile.mono', false);

  // Free the PDF's blob URL when it is replaced or the page closes.
  useEffect(() => {
    if (!pdf) return;
    return () => URL.revokeObjectURL(pdf.url);
  }, [pdf]);

  async function handleFiles(files: File[]) {
    const pdfs = files.filter(isPdf);
    const pictures = files.filter((file) => !isPdf(file) && isImageFile(file));
    const texts = files.filter((file) => !isPdf(file) && !isImageFile(file) && isText(file));
    const skipped = files.filter((file) => !isPdf(file) && !isImageFile(file) && !isText(file));
    const notes: string[] = [];
    if (skipped.length) {
      notes.push(`Skipped ${skipped.map((file) => file.name).join(', ')}. For Word or Excel files, use Word to PDF or Excel to PDF in PDF & Convert.`);
    }

    if (pdfs.length) {
      const file = pdfs[0];
      if (pdfs.length > 1 || pictures.length || texts.length) notes.push(`Showing ${file.name}. Print one PDF at a time.`);
      setImages([]);
      setText(null);
      setPdf({ url: URL.createObjectURL(file), name: file.name, size: file.size });
    } else if (pictures.length) {
      const room = MAX_IMAGES - (pdf || text ? 0 : images.length);
      if (pictures.length > room) notes.push(`Up to ${MAX_IMAGES} photos at a time.`);
      const loaded = await Promise.all(pictures.slice(0, Math.max(0, room)).map(readImage));
      setPdf(null);
      setText(null);
      setImages((current) => [...(pdf || text ? [] : current), ...loaded].slice(0, MAX_IMAGES));
    } else if (texts.length) {
      const file = texts[0];
      if (texts.length > 1) notes.push(`Showing ${file.name}. Print one text file at a time.`);
      const content = await file.text();
      setPdf(null);
      setImages([]);
      setText({ name: file.name, content });
    }
    setNotice(notes.length ? notes.join(' ') : null);
  }

  function clearAll() {
    setPdf(null);
    setImages([]);
    setText(null);
    setNotice(null);
  }

  if (pdf) return <PdfView pdf={pdf} notice={notice} onFiles={(files) => void handleFiles(files)} onClear={clearAll} />;

  const title = photoFirst && !text ? 'Print photos' : 'Print a file';
  const picker = photoFirst ? (
    <DropZone
      accept="image/*"
      multiple
      onFiles={(files) => void handleFiles(files)}
      icon={<ImageIcon size={28} />}
      title="Pick photos"
      hint="One or many. Or drop them here."
    />
  ) : (
    <DropZone
      accept={ANY_FILE}
      multiple
      onFiles={(files) => void handleFiles(files)}
      icon={<Upload size={28} />}
      title="Pick a PDF, photo or text file"
      hint="Or drop it here."
    />
  );
  const switchLink = (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={() => {
        const next = new URLSearchParams(params);
        if (photoFirst) next.delete('photo');
        else next.set('photo', '1');
        setParams(next, { replace: true });
      }}>
      <Morph when={photoFirst} on={FileTxt} off={ImageIcon} size={16} />
      {photoFirst ? 'Print a PDF or text file instead' : 'Print photos instead'}
    </button>
  );

  if (text) {
    return (
      <EditorPage title={title} caption="Text files print as they are, line by line." html={textFileHtml(text.content, { size: textSize, mono, title: text.name })} fileName={text.name}>
        <Group>
          <FileRow icon={<FileTxt size={22} />} name={text.name} detail={`${text.content.split('\n').length} lines`} />
          <DropZone accept={ANY_FILE} multiple onFiles={(files) => void handleFiles(files)} icon={<Upload size={22} />} title="Pick another file" />
        </Group>
        {notice ? <div className="notice">{notice}</div> : null}
        <Group title="Text">
          <Segmented
            label="Size"
            value={textSize}
            options={[
              { value: 'small' as TextSize, label: 'Small' },
              { value: 'normal' as TextSize, label: 'Normal' },
              { value: 'large' as TextSize, label: 'Large' },
            ]}
            onChange={setTextSize}
          />
          <Toggle label="Typewriter font (keeps columns lined up)" checked={mono} onChange={setMono} />
        </Group>
        <ClearButton label="Remove file" question="Remove this file?" onClear={clearAll} />
      </EditorPage>
    );
  }

  const html = images.length ? imagesHtml(images, { perPage, fit, turn }) : EMPTY_HTML;
  const per = Number(perPage);
  const pages = Math.ceil(images.length / per);

  return (
    <EditorPage
      title={title}
      caption={photoFirst ? 'Put your photos on A4, one or a few per page.' : 'Pick a PDF, a photo or a text file and print it on A4.'}
      html={html}
      fileName={images.length === 1 ? images[0].name.replace(/\.[^.]+$/, '') : `${images.length} photos`}
      kind="image"
      canPrint={images.length > 0}
      emptyHint={photoFirst ? 'Pick photos to see the pages.' : 'Pick a file to see it here.'}>
      {images.length === 0 ? (
        <>
          {fromWhatsApp ? (
            <div className="notice">
              Files from WhatsApp: on a computer, open WhatsApp Web, download the PDF or photo, then pick it here. On a phone, the Seznik
              app can print straight from WhatsApp’s Share button.
            </div>
          ) : null}
          {picker}
          {switchLink}
        </>
      ) : (
        <Group title={`Photos (${images.length}) · ${pages} ${pages === 1 ? 'page' : 'pages'}`}>
          <ThumbList
            items={images}
            canAdd={images.length < MAX_IMAGES}
            onAdd={(files) => void handleFiles(files)}
            onRemove={(index) => setImages((current) => current.filter((_, i) => i !== index))}
            onEdit={setEditing}
          />
          {images.length === 1 ? (
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(0)}>
              <Pencil size={17} /> Edit photo: crop, light, text and more
            </button>
          ) : null}
        </Group>
      )}
      {notice ? <div className="notice">{notice}</div> : null}
      {editing !== null && images[editing] ? (
        <Suspense fallback={null}>
          <PhotoEditor
            uri={images[editing].edited?.from ?? images[editing].uri}
            name={images[editing].name}
            edit={images[editing].edited?.edit}
            onClose={() => setEditing(null)}
            onDone={(photo) => {
              setImages((current) =>
                current.map((item, i) => {
                  if (i !== editing) return item;
                  const from = item.edited?.from ?? item.uri;
                  return photo ? { ...item, uri: photo.uri, width: photo.width, height: photo.height, edited: { from, edit: photo.edit } } : { ...item, uri: from, edited: undefined };
                }),
              );
              setEditing(null);
            }}
          />
        </Suspense>
      ) : null}

      {images.length > 0 ? (
        <>
          <Group title="Layout">
            <Segmented
              label="Photos per page"
              value={perPage}
              options={[
                { value: '1' as PerPage, label: '1' },
                { value: '2' as PerPage, label: '2' },
                { value: '4' as PerPage, label: '4' },
                { value: '6' as PerPage, label: '6' },
              ]}
              onChange={setPerPage}
            />
            <Segmented
              label="Size in the box"
              value={fit}
              options={[
                { value: 'fit' as ImageFit, label: 'Whole photo' },
                { value: 'fill' as ImageFit, label: 'Fill the box' },
              ]}
              onChange={setFit}
            />
            <p className="caption">{fit === 'fit' ? 'Nothing is cut off. There may be white space around the photo.' : 'Fills the space. The edges may be cut off.'}</p>
            <Toggle label="Turn photos to print bigger" checked={turn} onChange={setTurn} />
          </Group>
          <ClearButton label="Remove all photos" question="Remove all photos?" onClear={clearAll} />
        </>
      ) : null}
    </EditorPage>
  );
}

function FileRow({ icon, name, detail }: { icon: ReactNode; name: string; detail: string }) {
  return (
    <div className="ps-file-row">
      <StoryBox className="ps-file-icon">{icon}</StoryBox>
      <div className="grow">
        <b title={name}>{name}</b>
        <span className="caption">{detail}</span>
      </div>
    </div>
  );
}

/** A PDF in the browser's own viewer, with Print and Open buttons. */
function PdfView({ pdf, notice, onFiles, onClear }: { pdf: Pdf; notice: string | null; onFiles: (files: File[]) => void; onClear: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useToast();

  // Wait for the viewer before printing, but never leave the button stuck if onLoad does not fire.
  useEffect(() => {
    setLoaded(false);
    const timer = setTimeout(() => setLoaded(true), 2500);
    return () => clearTimeout(timer);
  }, [pdf.url]);

  // The pages as pictures, for the Seznik printer here or on another device. The browser's own Print does not need them.
  const [pages, setPages] = useState<{ url: string; html: string | null } | null>(null);
  useEffect(() => {
    let html: string | null = null;
    let gone = false;
    const free = () => html && void import('~/lib/pdf/render').then((m) => m.revokePrintHtml(html!));
    void (async () => {
      try {
        const [m, bytes] = await Promise.all([import('~/lib/pdf/render'), fetch(pdf.url).then((r) => r.arrayBuffer())]);
        html = await m.pdfToPrintHtml(new Uint8Array(bytes), pdf.name);
      } catch {
        // A locked or damaged PDF: the browser's own viewer may still open and print it.
      }
      if (gone) free();
      else setPages({ url: pdf.url, html });
    })();
    return () => {
      gone = true;
      free();
    };
  }, [pdf.url, pdf.name]);
  const ready = pages?.url === pdf.url ? pages : null;

  function openTab() {
    window.open(pdf.url, '_blank', 'noopener');
  }

  function print() {
    try {
      const win = frame.current?.contentWindow;
      if (!win) throw new Error('No viewer');
      win.focus();
      win.print();
    } catch {
      // Some browsers do not let a page print an embedded PDF: open it so its own Print button works.
      openTab();
      setToast('Use the print button in the new tab');
    }
  }

  return (
    <>
      <PageHead title="Print a PDF" caption="Print it on your Seznik printer, on another device, or on any printer." />
      <div className="editor">
        <div className="editor-form fade-in">
          <Group>
            <FileRow icon={<FilePdf size={22} />} name={pdf.name} detail={`PDF · ${sizeLabel(pdf.size)}`} />
            <DropZone accept={ANY_FILE} multiple onFiles={onFiles} icon={<Upload size={22} />} title="Pick another file" />
          </Group>
          {notice ? <div className="notice">{notice}</div> : null}
          <Group title="Before you print">
            <p className="small muted">“Print on Seznik” prints straight away. Use “Pages to print” to pick only some pages. For “Other printer”, choose paper size A4 and scale 100%.</p>
          </Group>
          <ClearButton label="Remove file" question="Remove this PDF?" onClear={onClear} />
        </div>
        <div className="editor-preview fade-in">
          {ready?.html ? <PrintBar key={pdf.url} html={ready.html} name={pdf.name} kind="document" onOtherPrinter={loaded ? print : undefined} onOpen={openTab} /> : ready ? null : <p className="small muted" role="status">Getting the pages ready to print…</p>}
          {/* The same two buttons are in the print bar above once the pages are ready. */}
          {ready?.html ? null : (
            <div className="preview-bar pdf-more-bar">
              <button className={`btn ${ready ? 'btn-primary' : 'btn-ghost'}`} disabled={!loaded} onClick={print}>
                <Printer size={18} /> Other printer
              </button>
              <span className="spacer" />
              <button className="btn btn-ghost btn-sm" onClick={openTab} title="Open in a new tab">
                <ExternalLink size={16} /> Open in tab
              </button>
            </div>
          )}
          {ready && !ready.html ? <p className="small muted" role="status">This PDF is locked or damaged, so it can’t go straight to the Seznik printer. Try “Other printer”, or unlock it in PDF & Convert.</p> : null}
          {toast}
          <iframe ref={frame} key={pdf.url} className="ps-pdf" src={pdf.url} title={pdf.name} onLoad={() => setLoaded(true)} />
        </div>
      </div>
    </>
  );
}
