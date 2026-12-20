/**
 * The app's addresses that more than one file links to. "/" is always the
 * homepage; the workspace starts at /matrix. Old addresses redirect
 * permanently (next.config.ts and the pages that read a query): see the
 * "URLs" section of docs/SPEC.md before changing one.
 */
export const ROUTES = {
  home: "/",
  matrix: "/matrix",
  login: "/login",
  signUp: "/signup",
  notes: "/notes",
} as const;

/** One note's own address: /notes/<id>. */
export function noteHref(id: string): string {
  return `${ROUTES.notes}/${encodeURIComponent(id)}`;
}
