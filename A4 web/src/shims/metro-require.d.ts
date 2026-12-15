/**
 * The phone app's tattoo flash list (src/constants/tattoos/flash.ts) uses Metro's `require()` for its PNGs.
 * vite.config.ts (flashRequires) rewrites those into ES imports, so at runtime each one is an image URL.
 */
declare function require(id: string): number;
