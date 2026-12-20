import { permanentRedirect } from "next/navigation";

import { noteHref } from "@/lib/routes";

/** The screen is in ./layout.tsx. Here: the old deep link `/notes?note=<id>`
 *  moves to the note's own address. */
export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const { note } = await searchParams;
  if (typeof note === "string" && note) permanentRedirect(noteHref(note));
  return null;
}
