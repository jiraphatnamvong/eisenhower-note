import { Suspense } from "react";

import { NotesClient } from "@/components/notes/notes-client";

export const metadata = { title: "Notes — Eisenhower Note" };

export default function NotesPage() {
  return (
    // useSearchParams (deep link from the palette) needs a Suspense boundary.
    <Suspense>
      <NotesClient />
    </Suspense>
  );
}
