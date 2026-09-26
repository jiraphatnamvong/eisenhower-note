import { Suspense } from "react";

import { NotesScreen } from "@/components/notes/notes-screen";

export const metadata = { title: "Notes — Eisenhower Note" };

export default function NotesPage() {
  return (
    // useSearchParams (deep link from the palette) needs a Suspense boundary.
    <Suspense>
      <NotesScreen />
    </Suspense>
  );
}
