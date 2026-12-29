/** What the person used last, then our own picks, without repeats. */
export function suggest<T extends { href: string }>(items: T[], picks: string[], used: string[], count: number): T[] {
  const out: T[] = [];
  for (const href of [...used, ...picks]) {
    const item = items.find((t) => t.href === href);
    if (item && !out.includes(item)) out.push(item);
    if (out.length === count) break;
  }
  return out;
}
