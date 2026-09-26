"use client";

import { PlusIcon, StickyNoteIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { BoardBand } from "@/components/board/board";
import { OutlinedPlate } from "@/components/board/plate";
import { useCreateNote, useNotes } from "@/lib/hooks/use-notes";

import { NoteEditor } from "./note-editor";

/**
 * Notes (FR-N1): one wide writing board. The band is the only chrome — a
 * switcher listing every note, New note, the save state, and delete. The
 * open note lives in the URL (`?note=<id>`, also the palette's deep link),
 * falling back to the most recently edited note.
 */
export function NotesScreen() {
  const { data: notes } = useNotes();
  const createNote = useCreateNote();
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("note");
  // The note created in this visit opens with the title ready to type.
  const [justCreated, setJustCreated] = useState<string | null>(null);

  const recent = [...(notes ?? [])].sort((a, b) =>
    b.updated_at.localeCompare(a.updated_at),
  );
  const selected = notes?.find((n) => n.id === selectedId) ?? recent[0] ?? null;

  function open(id: string | null) {
    router.replace(id ? `/notes?note=${id}` : "/notes", { scroll: false });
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
      <section
        aria-label="Notes"
        className="bg-card mx-auto flex w-full max-w-4xl flex-[1_0_auto] flex-col overflow-hidden rounded-[4px] border"
      >
        {notes && notes.length === 0 ? (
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
          <p className="text-muted-foreground m-auto text-sm">Loading notes…</p>
        )}
      </section>
    </div>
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
      <BoardBand
        plate={
          <OutlinedPlate>
            <StickyNoteIcon className="size-4" />
          </OutlinedPlate>
        }
        title="Notes"
        titleAs="h2"
        count={0}
      />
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
