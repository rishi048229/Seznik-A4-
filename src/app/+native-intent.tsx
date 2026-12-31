/**
 * "Open with Seznik A4" from WhatsApp or Files arrives as a content:// link.
 * The file itself is read by the native share module; here we only send the
 * app to the Share screen instead of an unknown route.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/^(content|file):\/\//i.test(path)) return '/share';
    return path;
  } catch {
    return '/';
  }
}
