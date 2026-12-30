import { type PDFDocument, PDFArray, PDFDict, PDFHexString, PDFName, PDFNull, PDFNumber, type PDFObject, PDFObjectCopier, PDFPage, PDFRef, PDFString } from 'pdf-lib';

/**
 * Copies pages from one PDF into another the way people expect: fonts and pictures the pages share are stored
 * once (pdf-lib's own copyPages, called page by page, stores them again for every page), links and bookmarks
 * follow their page to its new place, forms can still be filled, hidden layers stay hidden, and nothing of a
 * page that was left out stays in the file.
 */

const N = (name: string) => PDFName.of(name);
const dictOf = (o: unknown) => (o instanceof PDFDict ? o : null);
const nameOf = (o: unknown) => (o instanceof PDFName ? o.decodeText() : '');

/** pdf-lib's copier remembers what it has copied here: seeding it says where each page went. */
type Seen = Map<PDFObject, PDFObject>;
type Bookmark = { title: PDFObject; dest?: PDFObject; action?: PDFObject; style: [string, PDFObject][]; open: boolean; children: Bookmark[] };

const textOf = (o: unknown) => {
  try {
    return o instanceof PDFString || o instanceof PDFHexString || o instanceof PDFName ? o.decodeText() : null;
  } catch {
    return null;
  }
};

/** Named places ("chapter2") → the page and position they stand for. */
function namedPlaces(src: PDFDocument) {
  const places = new Map<string, PDFArray>();
  const put = (key: string | null, value: unknown) => {
    const array = value instanceof PDFDict ? value.lookup(N('D')) : value;
    if (key !== null && array instanceof PDFArray) places.set(key, array);
  };
  const old = dictOf(src.catalog.lookup(N('Dests')));
  for (const [key] of old?.entries() ?? []) put(key.decodeText(), old!.lookup(key));
  const seen = new Set<PDFDict>();
  const walk = (node: PDFDict | null) => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    const names = node.lookup(N('Names'));
    if (names instanceof PDFArray) for (let i = 0; i + 1 < names.size(); i += 2) put(textOf(names.lookup(i)), names.lookup(i + 1));
    const kids = node.lookup(N('Kids'));
    if (kids instanceof PDFArray) for (let i = 0; i < kids.size(); i += 1) walk(dictOf(kids.lookup(i)));
  };
  walk(dictOf(dictOf(src.catalog.lookup(N('Names')))?.lookup(N('Dests'))));
  return places;
}

/** Where a link or bookmark jumps to inside the file, or null (a web link, nothing). */
function placeOf(item: PDFDict, places: Map<string, PDFArray>): PDFArray | null {
  const action = dictOf(item.lookup(N('A')));
  const dest = item.lookup(N('Dest')) ?? (nameOf(action?.lookup(N('S'))) === 'GoTo' ? action!.lookup(N('D')) : undefined);
  if (dest instanceof PDFArray) return dest;
  const key = textOf(dest);
  return key === null ? null : (places.get(key) ?? null);
}

export class PageCopier {
  private readonly bookmarks: Bookmark[] = [];
  private readonly fieldNames = new Set<string>();
  private readonly pageRefs = new Set<PDFRef>();
  private fields: PDFArray | null = null;

  constructor(private readonly out: PDFDocument) {}

  /**
   * Prepares `src` for copying `indexes` (0-based, repeats allowed). `page()` gives the next one, ready for
   * addPage; `done()` brings over the form and bookmarks once the pages are in.
   */
  open(src: PDFDocument, indexes: number[]) {
    const { out } = this;
    const copier = PDFObjectCopier.for(src.context, out.context);
    const seen = (copier as unknown as { traversedObjects: Seen }).traversedObjects;
    const pages = src.getPages();
    const wanted = new Set(indexes);
    const spot = new Map<number, PDFRef>();
    pages.forEach((p, i) => {
      if (!wanted.has(i)) seen.set(p.ref, PDFNull);
      else {
        const ref = out.context.nextRef();
        spot.set(i, ref);
        seen.set(p.ref, ref);
      }
    });
    const places = safe(() => namedPlaces(src), new Map<string, PDFArray>());
    const used = new Set<number>();
    const made: PDFPage[] = [];

    const page = (index: number): PDFPage => {
      const node = pages[index].node;
      const annots = safe(() => node.Annots(), undefined);
      const again = used.has(index);
      for (let i = 0; i < (annots?.size() ?? 0); i += 1) {
        const annot = dictOf(annots!.lookup(i));
        if (!annot) continue;
        if (again) {
          // The same page twice: its notes and fields must be separate objects.
          seen.delete(annot);
          const raw = annots!.get(i);
          if (raw instanceof PDFRef) seen.delete(raw);
        }
        if (nameOf(annot.lookup(N('Subtype'))) !== 'Link') continue;
        const place = safe(() => placeOf(annot, places), null);
        if (place) {
          annot.delete(N('A'));
          annot.set(N('Dest'), place);
        }
      }
      if (again && annots) {
        seen.delete(annots);
        const raw = node.get(N('Annots'));
        if (raw instanceof PDFRef) seen.delete(raw);
      }
      const leaf = copier.copy(node);
      const ref = again ? out.context.nextRef() : spot.get(index)!;
      out.context.assign(ref, leaf);
      used.add(index);
      this.pageRefs.add(ref);
      dropDeadLinks(leaf.lookup(N('Annots')));
      const copy = PDFPage.of(leaf, ref, out);
      made.push(copy);
      return copy;
    };

    const done = () => {
      safe(() => this.takeForm(src, copier, made), undefined);
      safe(() => this.takeLayers(src, copier), undefined);
      safe(() => {
        const root = dictOf(src.catalog.lookup(N('Outlines')));
        if (root) this.bookmarks.push(...readBookmarks(root, places, copier, 0, new Set()));
      }, undefined);
    };
    return { page, done };
  }

  /** The form: every field that has a box on a copied page, with the fonts it is typed in. */
  private takeForm(src: PDFDocument, copier: PDFObjectCopier, made: PDFPage[]) {
    const { out } = this;
    const { context } = out;
    const form = dictOf(src.catalog.lookup(N('AcroForm')));
    if (!form) return;
    const boxes = new Set<PDFDict>();
    const roots = new Set<PDFRef>();
    for (const p of made) {
      const annots = p.node.Annots();
      for (let i = 0; i < (annots?.size() ?? 0); i += 1) {
        const box = dictOf(annots!.lookup(i));
        if (!box || nameOf(box.lookup(N('Subtype'))) !== 'Widget') continue;
        boxes.add(box);
        let ref = annots!.get(i);
        if (!(ref instanceof PDFRef)) {
          ref = context.register(box);
          annots!.set(i, ref);
        }
        let at = ref as PDFRef;
        for (let up = 0; up < 32; up += 1) {
          const parent = dictOf(context.lookup(at))?.get(N('Parent'));
          if (!(parent instanceof PDFRef) || !dictOf(context.lookup(parent))) break;
          at = parent;
        }
        // A page used twice: its second set of boxes belongs to the same fields.
        const kids = dictOf(box.lookup(N('Parent')))?.lookup(N('Kids'));
        if (kids instanceof PDFArray && !kids.asArray().includes(ref)) kids.push(ref);
        roots.add(at);
      }
    }
    if (!roots.size) return;
    // Boxes that sat on pages left out.
    const prune = (field: PDFDict, depth: number): boolean => {
      const kids = field.lookup(N('Kids'));
      if (!(kids instanceof PDFArray) || depth > 32) return boxes.has(field);
      const keep = kids.asArray().filter((k) => {
        const kid = dictOf(k instanceof PDFRef ? context.lookup(k) : k);
        return !!kid && prune(kid, depth + 1);
      });
      field.set(N('Kids'), context.obj(keep));
      return keep.length > 0 || boxes.has(field);
    };
    const acro = out.catalog.getOrCreateAcroForm().dict;
    if (!this.fields) {
      this.fields = context.obj([]);
      acro.set(N('Fields'), this.fields);
    }
    const fresh = new Set<string>();
    const da = form.get(N('DA'));
    for (const ref of roots) {
      const field = context.lookup(ref, PDFDict);
      prune(field, 0);
      if (da && !field.get(N('DA'))) field.set(N('DA'), copier.copy(da));
      // The same form joined twice: fields of one name would share one answer.
      const own = textOf(field.lookup(N('T'))) ?? '';
      let name = own;
      for (let n = 2; this.fieldNames.has(name) || fresh.has(name); n += 1) name = `${own} ${n}`;
      if (name !== own) field.set(N('T'), PDFHexString.fromText(name));
      fresh.add(name);
      this.fields.push(ref);
    }
    for (const name of fresh) this.fieldNames.add(name);
    if (da && !acro.get(N('DA'))) acro.set(N('DA'), copier.copy(da));
    const need = form.get(N('NeedAppearances'));
    if (need) acro.set(N('NeedAppearances'), copier.copy(need));
    const from = form.get(N('DR'));
    const fonts = from ? dictOf(from instanceof PDFRef ? context.lookup(copier.copy(from)) : copier.copy(from)) : null;
    if (!fonts) return;
    const have = dictOf(acro.lookup(N('DR')));
    if (!have) acro.set(N('DR'), fonts);
    else {
      for (const [kind] of fonts.entries()) {
        const more = dictOf(fonts.lookup(kind));
        const mine = dictOf(have.lookup(kind));
        if (!mine) have.set(kind, fonts.get(kind)!);
        else for (const [key, value] of more?.entries() ?? []) if (!mine.get(key)) mine.set(key, value);
      }
    }
  }

  /** Layers (optional content): without this list, viewers would show the hidden ones too. */
  private takeLayers(src: PDFDocument, copier: PDFObjectCopier) {
    const { out } = this;
    const from = dictOf(src.catalog.lookup(N('OCProperties')));
    if (!from) return;
    const next = copier.copy(from);
    const have = dictOf(out.catalog.lookup(N('OCProperties')));
    if (!have) {
      out.catalog.set(N('OCProperties'), next);
      return;
    }
    const join = (a: PDFDict | null, b: PDFDict | null, key: string) => {
      const more = b?.lookup(N(key));
      if (!a || !(more instanceof PDFArray)) return;
      const list = a.lookup(N(key));
      if (list instanceof PDFArray) more.asArray().forEach((o) => list.push(o));
      else a.set(N(key), more);
    };
    join(have, next, 'OCGs');
    for (const key of ['ON', 'OFF', 'Order']) join(dictOf(have.lookup(N('D'))), dictOf(next.lookup(N('D'))), key);
  }

  /** Writes the bookmarks of every file, in order. Call once, after the last `done()`. */
  finish() {
    if (!this.bookmarks.length) return;
    const { context } = this.out;
    const write = (items: Bookmark[], parent: PDFRef) => {
      const refs = items.map(() => context.nextRef());
      items.forEach((item, i) => {
        const dict = context.obj({ Title: item.title, Parent: parent });
        if (i) dict.set(N('Prev'), refs[i - 1]);
        if (i + 1 < refs.length) dict.set(N('Next'), refs[i + 1]);
        if (item.dest) dict.set(N('Dest'), item.dest);
        else if (item.action) dict.set(N('A'), item.action);
        for (const [key, value] of item.style) dict.set(N(key), value);
        if (item.children.length) {
          const kids = write(item.children, refs[i]);
          dict.set(N('First'), kids[0]);
          dict.set(N('Last'), kids[kids.length - 1]);
          dict.set(N('Count'), PDFNumber.of((item.open ? 1 : -1) * kids.length));
        }
        context.assign(refs[i], dict);
      });
      return refs;
    };
    const root = context.nextRef();
    const refs = write(this.bookmarks, root);
    context.assign(root, context.obj({ Type: 'Outlines', First: refs[0], Last: refs[refs.length - 1], Count: refs.length }));
    this.out.catalog.set(N('Outlines'), root);
  }
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

/** A link whose page was left out would do nothing. */
function dropDeadLinks(annots: unknown) {
  if (!(annots instanceof PDFArray)) return;
  for (let i = annots.size() - 1; i >= 0; i -= 1) {
    const annot = dictOf(annots.lookup(i));
    const dest = annot && nameOf(annot.lookup(N('Subtype'))) === 'Link' ? annot.lookup(N('Dest')) : null;
    if (dest instanceof PDFArray && dest.size() && dest.get(0) === PDFNull) annots.remove(i);
  }
}

function readBookmarks(parent: PDFDict, places: Map<string, PDFArray>, copier: PDFObjectCopier, depth: number, seen: Set<PDFDict>): Bookmark[] {
  const list: Bookmark[] = [];
  if (depth > 24) return list;
  for (let item = dictOf(parent.lookup(N('First'))); item && !seen.has(item); item = dictOf(item.lookup(N('Next')))) {
    seen.add(item);
    const title = item.lookup(N('Title'));
    if (!title) continue;
    const children = readBookmarks(item, places, copier, depth + 1, seen);
    const place = placeOf(item, places);
    const dest = place ? copier.copy(place) : null;
    const lives = !!dest && dest.size() > 0 && dest.get(0) !== PDFNull;
    const action = dictOf(item.lookup(N('A')));
    const web = action && nameOf(action.lookup(N('S'))) === 'URI' ? copier.copy(action) : undefined;
    if (!lives && !web && !children.length) continue;
    const count = item.lookup(N('Count'));
    const style = ['C', 'F'].flatMap((key): [string, PDFObject][] => {
      const value = item!.lookup(N(key));
      return value ? [[key, copier.copy(value)]] : [];
    });
    list.push({ title: copier.copy(title), dest: lives ? dest! : undefined, action: web, style, open: count instanceof PDFNumber && count.asNumber() > 0, children });
  }
  return list;
}
