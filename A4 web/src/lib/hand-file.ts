import { useEffect, useRef } from 'react';

/** A file chosen on one page (Cloud files) and opened by a tool on another: the tool's own file box picks it up. */
let handed: { file: File; path: string } | null = null;

/** Call just before going to `path`. */
export function handFile(file: File, path: string) {
  handed = { file, path };
}

export function useHandedFile(onFiles: (files: File[]) => void) {
  const latest = useRef(onFiles);
  useEffect(() => {
    latest.current = onFiles;
  });
  useEffect(() => {
    if (handed?.path !== window.location.pathname) return;
    const { file } = handed;
    handed = null;
    latest.current([file]);
  }, []);
}
