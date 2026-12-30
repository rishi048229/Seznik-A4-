import { ArrowUpRight, Info } from '~/components/icons/glyph';
import { useRef, useState, type ClipboardEvent, type FormEvent } from 'react';

import { escapeHtml, wrapPrintHtml } from '@/lib/documents/html';
import { EditorPage, Group, Segmented, TextField, Toggle, useStoredState } from '~/components/ui';

const SHORTCUTS: { group: string; items: { name: string; url: string }[] }[] = [
  {
    group: 'Search',
    items: [
      { name: 'Google', url: 'https://www.google.com' },
      { name: 'Bing', url: 'https://www.bing.com' },
      { name: 'DuckDuckGo', url: 'https://duckduckgo.com' },
    ],
  },
  {
    group: 'Mail',
    items: [
      { name: 'Gmail', url: 'https://mail.google.com' },
      { name: 'Outlook', url: 'https://outlook.live.com' },
    ],
  },
  {
    group: 'Read',
    items: [
      { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
      { name: 'LinkedIn', url: 'https://www.linkedin.com' },
    ],
  },
];

const DROP = 'script,style,link,meta,iframe,frame,object,embed,form,input,button,select,textarea,noscript,template,video,audio,canvas,nav,header,footer,aside';

/** Keeps the words, headings, lists, tables, links and pictures of pasted web content; drops scripts, styles and page furniture. */
function cleanHtml(html: string, images: boolean) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll(DROP).forEach((node) => node.remove());
  if (!images) doc.querySelectorAll('img,picture,svg').forEach((node) => node.remove());
  doc.body.querySelectorAll('*').forEach((node) => {
    for (const attribute of Array.from(node.attributes)) {
      const name = attribute.name.toLowerCase();
      const keep = name === 'href' || name === 'src' || name === 'alt' || name === 'colspan' || name === 'rowspan';
      if (!keep || /^\s*javascript:/i.test(attribute.value)) node.removeAttribute(attribute.name);
    }
  });
  return doc.body.innerHTML.trim();
}

function normalizeUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

type Size = 'small' | 'normal' | 'large';
const FONT: Record<Size, string> = { small: '10pt', normal: '11.5pt', large: '13.5pt' };

/**
 * The app's "Print webpage" screen opens sites in a built-in browser and prints them. A website
 * can't load or print another website (browsers block it), so the web offers the honest routes:
 * open the page in a new tab and print it there, or paste its content here and print it as clean A4.
 */
export function Browser() {
  const [url, setUrl] = useState('https://');
  const [title, setTitle] = useStoredState('browser.title', '');
  const [content, setContent] = useState('');
  const [size, setSize] = useStoredState<Size>('browser.size', 'normal');
  const [images, setImages] = useStoredState('browser.images', true);
  const [source, setSource] = useStoredState('browser.source', true);
  const editor = useRef<HTMLDivElement>(null);

  function open(target = url, event?: FormEvent) {
    event?.preventDefault();
    const next = normalizeUrl(target);
    if (!next || next === 'https://') return;
    setUrl(next);
    window.open(next, '_blank', 'noopener');
  }

  function onPaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const html = event.clipboardData.getData('text/html');
    const text = event.clipboardData.getData('text/plain');
    const piece = html ? cleanHtml(html, true) : escapeHtml(text).replace(/\n/g, '<br />');
    document.execCommand('insertHTML', false, piece);
    setContent(editor.current?.innerHTML ?? '');
  }

  const body = cleanHtml(content, images);
  const hasText = Boolean(body.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()) || /<img/i.test(body);
  const link = normalizeUrl(url);
  const hasLink = Boolean(link) && link !== 'https://';
  const head = [
    title.trim() ? `<h1>${escapeHtml(title.trim())}</h1>` : '',
    source && hasLink ? `<p class="src">${escapeHtml(link)} · ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>` : '',
  ].join('');
  const html = wrapPrintHtml(
    `${head}<article>${body}</article>`,
    `@page { size: A4; margin: 14mm; }
     body { font-size: ${FONT[size]}; line-height: 1.5; color: #000; }
     h1 { font-size: 1.7em; margin: 0 0 2mm; }
     .src { font-size: 8.5pt; color: #333; margin: 0 0 6mm; word-break: break-all; }
     article img { max-width: 100%; height: auto; }
     article table { border-collapse: collapse; max-width: 100%; }
     article td, article th { border: 0.3mm solid #000; padding: 1mm 2mm; }
     article a { color: #000; }
     article pre, article code { white-space: pre-wrap; word-break: break-word; }`
  );

  return (
    <EditorPage
      title="Print webpage"
      caption="Paste a page’s text here for a clean A4, or open the site and print it there."
      html={html}
      fileName={title.trim() || 'Webpage'}
      kind="document"
      canPrint={hasText}
      emptyHint="Paste the page’s text (or a recipe, ticket or article) to see it on A4.">
      <Group title="Open a website">
        <form className="row" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto', alignItems: 'end' }} onSubmit={(event) => open(url, event)}>
          <TextField label="Address" type="url" value={url} onChange={setUrl} placeholder="https://" />
          <button type="submit" className="btn btn-ghost" disabled={!hasLink} title={hasLink ? undefined : 'Type a website address first'}>
            Open <ArrowUpRight size={16} />
          </button>
        </form>
        {hasLink ? null : <p className="caption">Type a website address, or pick one below.</p>}
        {SHORTCUTS.map((group) => (
          <div key={group.group} className="field">
            <span>{group.group}</span>
            <div className="chip-row" style={{ flexWrap: 'wrap' }}>
              {group.items.map((item) => (
                <button key={item.name} type="button" className="chip-btn" onClick={() => open(item.url)}>
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        ))}
        <p className="honest-note">
          <Info size={16} />
          <span>
            Browsers don’t let one website open or print another, so the site opens in a new tab. Print it there with Ctrl+P (⌘P on a Mac), or
            copy what you need and paste it below to print it here.
          </span>
        </p>
      </Group>

      <Group title="Paste the page">
        <div
          ref={editor}
          className="input paste-box"
          contentEditable
          role="textbox"
          aria-multiline="true"
          aria-label="Pasted page"
          data-placeholder="Select the text on the site, copy it, and paste it here. Headings, lists and tables are kept."
          suppressContentEditableWarning
          onPaste={onPaste}
          onInput={(event) => setContent(event.currentTarget.innerHTML)}
          style={{ minHeight: 180, maxHeight: 360, overflow: 'auto' }}
        />
        <div className="row" style={{ gridTemplateColumns: 'auto auto', justifyContent: 'start' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={!content}
            onClick={() => {
              if (editor.current) editor.current.innerHTML = '';
              setContent('');
            }}>
            Clear
          </button>
        </div>
      </Group>

      <Group title="Page">
        <TextField label="Title" value={title} onChange={setTitle} placeholder="Optional, printed at the top" />
        <Segmented<Size>
          label="Text size"
          value={size}
          onChange={setSize}
          options={[
            { value: 'small', label: 'Small' },
            { value: 'normal', label: 'Normal' },
            { value: 'large', label: 'Large' },
          ]}
        />
        <Toggle label="Print the pictures" checked={images} onChange={setImages} />
        <Toggle label="Address and date under the title" checked={source} onChange={setSource} />
      </Group>
    </EditorPage>
  );
}
