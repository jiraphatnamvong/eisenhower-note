"use client";

import { PlusIcon, StickyNoteIcon } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { BoardBand } from "@/components/board/board";
import { OutlinedPlate } from "@/components/board/plate";
import { LoadingStatus, SkeletonBar } from "@/components/board/skeleton";
import { useCreateNote, useNotes } from "@/lib/hooks/use-notes";
import { noteHref, ROUTES } from "@/lib/routes";

import { NoteEditor } from "./note-editor";

/**
 * Notes: one wide writing board. The band is the only chrome — a
 * switcher listing every note, New note, the save state, and delete. The
 * open note lives in the URL (`/notes/<id>`, also the palette's deep link),
 * falling back to the most recently edited note. Rendered by the notes
 * layout, so switching notes keeps this screen mounted.
 */
export function NotesScreen() {
  const notesQuery = useNotes();
  const notes = notesQuery.data;
  const createNote = useCreateNote();
  const router = useRouter();
  const selectedId = useParams<{ id?: string }>().id ?? null;
  // The note created in this visit opens with the title ready to type.
  const [justCreated, setJustCreated] = useState<string | null>(null);

  const recent = [...(notes ?? [])].sort((a, b) =>
    b.updated_at.localeCompare(a.updated_at),
  );
  const selected = notes?.find((n) => n.id === selectedId) ?? recent[0] ?? null;

  function open(id: string | null) {
    router.replace(id ? noteHref(id) : ROUTES.notes, { scroll: false });
  }

  function newNote() {
    createNote.mutate(undefined, {
      onSuccess: (note) => {
        setJustCreated(note.id);
        open(note.id);
      },
    });
  }

  return (
    // One page scroll: the board grows with its note instead of scrolling
    // inside itself.
    <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto p-3 sm:p-5">
      <LoadingStatus loading={notesQuery.isPending}>
        Loading notes…
      </LoadingStatus>
      <section
        aria-label="Notes"
        aria-busy={notesQuery.isPending || undefined}
        className="bg-card mx-auto flex w-full max-w-4xl flex-[1_0_auto] flex-col overflow-hidden rounded-[4px] border"
      >
        {notesQuery.isError && !notes ? (
          <NotesError
            message={notesQuery.error.message}
            onRetry={() => notesQuery.refetch()}
          />
        ) : notes && notes.length === 0 ? (
          <EmptyNotes onNew={newNote} pending={createNote.isPending} />
        ) : selected ? (
          <NoteEditor
            key={selected.id}
            note={selected}
            notes={recent}
            autoFocusTitle={selected.id === justCreated}
            onPick={open}
            onNew={newNote}
            newPending={createNote.isPending}
            onDeleted={() => open(null)}
          />
        ) : (
          <NotesSkeleton />
        )}
      </section>
    </div>
  );
}

const NOTES_PLATE = (
  <OutlinedPlate>
    <StickyNoteIcon className="size-4" />
  </OutlinedPlate>
);

/** The writing board's shape (band, title, a few lines) while notes load. */
function NotesSkeleton() {
  return (
    <>
      <div className="bg-band text-band-foreground flex min-h-12 items-center gap-3 px-2 sm:px-3">
        {NOTES_PLATE}
        <SkeletonBar onBand className="h-3.5 w-32" />
        <SkeletonBar onBand className="ml-auto h-3 w-10" />
      </div>
      <div
        aria-hidden
        className="flex flex-1 flex-col px-4 pt-5 pb-8 sm:px-10 sm:pt-8"
      >
        <div className="mx-auto flex w-full max-w-[72ch] flex-col">
          <SkeletonBar className="h-7 w-1/2 sm:h-8" />
          <div className="bg-border my-4 h-px" />
          <div className="flex flex-col gap-3 pt-1">
            {["w-full", "w-11/12", "w-4/5", "w-2/3"].map((w) => (
              <SkeletonBar key={w} className={`h-3 ${w}`} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function NotesError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <>
      <BoardBand plate={NOTES_PLATE} title="Notes" titleAs="h2" />
      <div
        role="alert"
        className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center"
      >
        <p className="text-muted-foreground text-[15px]">
          Couldn’t load notes: {message}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="focus-visible:ring-ring min-h-11 rounded-sm text-sm font-semibold underline underline-offset-4 outline-none focus-visible:ring-2"
        >
          Retry
        </button>
      </div>
    </>
  );
}

function EmptyNotes({
  onNew,
  pending,
}: {
  onNew: () => void;
  pending: boolean;
}) {
  return (
    <>
      <BoardBand plate={NOTES_PLATE} title="Notes" titleAs="h2" count={0} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <p className="text-muted-foreground text-[15px]">
          No notes yet — capture a thought.
        </p>
        <button
          type="button"
          onClick={onNew}
          disabled={pending}
          className="bg-primary text-primary-foreground focus-visible:ring-ring hover:bg-primary/90 flex min-h-11 items-center gap-1.5 rounded-sm px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
        >
          <PlusIcon className="size-4" aria-hidden />
          New note
        </button>
      </div>
    </>
  );
}
