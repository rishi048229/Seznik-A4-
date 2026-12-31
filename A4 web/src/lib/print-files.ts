/**
 * The page pictures of a print are blob: files that the page which made them frees when it closes. A long print is still
 * reading them then, so it holds them first: they are freed once it lets go.
 */
const held = new Map<string, number>();
const due = new Set<string>();

const urlsOf = (html: string) => [...html.matchAll(/src="(blob:[^"]+)"/g)].map((m) => m[1]);

/** Keeps the pictures of `html` until the returned function is called. */
export function holdPrintFiles(html: string): () => void {
  const urls = urlsOf(html);
  urls.forEach((url) => held.set(url, (held.get(url) ?? 0) + 1));
  let done = false;
  return () => {
    if (done) return;
    done = true;
    for (const url of urls) {
      const left = (held.get(url) ?? 1) - 1;
      if (left > 0) held.set(url, left);
      else {
        held.delete(url);
        if (due.delete(url)) URL.revokeObjectURL(url);
      }
    }
  };
}

/** Frees the pictures of `html`, now or when the print that holds them ends. */
export function freePrintFiles(html: string) {
  for (const url of urlsOf(html)) {
    if (held.has(url)) due.add(url);
    else URL.revokeObjectURL(url);
  }
}
