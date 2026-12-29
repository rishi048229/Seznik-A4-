/**
 * Parts of the site that can be switched off for a version. The code stays in the repo; when a switch is off
 * nothing links to the part, its routes go to the Studio and its code is not in the built site.
 */
export const FEATURES = {
  /** Seznik Assistant (chat on the person's own AI key). Comes back in the next version: set to true. */
  assistant: false as boolean,
};
