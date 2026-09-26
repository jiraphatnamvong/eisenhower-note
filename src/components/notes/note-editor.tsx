"use client";

import { PlusIcon, StickyNoteIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { OutlinedPlate } from "@/components/board/plate";
import type { Note } from "@/lib/data";
import { useDeleteNote, useUpdateNote } from "@/lib/hooks/use-notes";

import { NoteSwitcher } from "./note-switcher";

function NewNoteButton({
  onNew,
  pending,
}: {
  onNew: () => void;
  pending: boolean;
}) {
  return (
    // 44px hit area on phones around a 36px outlined box.
    <button
      type="button"
      onClick={onNew}
      disabled={pending}
      className="group/new text-band-foreground grid min-h-11 min-w-11 place-items-center outline-none disabled:opacity-50 sm:min-h-0 sm:min-w-0"
    >
      <span className="group-focus-visible/new:ring-band-foreground flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-sm border border-white/25 px-2 text-sm font-semibold transition-colors group-hover/new:border-white/50 group-hover/new:bg-white/[0.08] group-focus-visible/new:ring-2 sm:px-2.5">
        <PlusIcon className="size-4" aria-hidden />
        <span className="sr-only sm:not-sr-only">New note</span>
      </span>
    </button>
  );
}

export function NoteEditor({
  note,
  notes,
  autoFocusTitle,
  onPick,
  onNew,
  newPending,
  onDeleted,
}: {
  note: Note;
  notes: Note[];
  autoFocusTitle: boolean;
  onPick: (id: string) => void;
  onNew: () => void;
  newPending: boolean;
  onDeleted: () => void;
}) {
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content_md);
  const [saved, setSaved] = useState({
    title: note.title,
    content: note.content_md,
  });
  const dirty = title !== saved.title || content !== saved.content;

  // Autosave: 800ms debounce, plus a flush on unmount so switching notes
  // mid-typing doesn't drop the last keystrokes.
  const latest = useRef({ id: note.id, title, content, dirty });
  useEffect(() => {
    latest.current = { id: note.id, title, content, dirty };
  });
  useEffect(() => {
    const mutate = updateNote.mutate;
    return () => {
      const { id, title, content, dirty } = latest.current;
      if (dirty) mutate({ id, patch: { title, content_md: content } });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- unmount only
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => {
      updateNote.mutate(
        { id: note.id, patch: { title, content_md: content } },
        { onSuccess: () => setSaved({ title, content }) },
      );
    }, 800);
    return () => clearTimeout(t);
  }, [dirty, title, content, note.id, updateNote]);

  // The body grows with its text (CSS field-sizing where supported, a
  // scrollHeight fallback elsewhere) so the page — not the board — scrolls.
  useEffect(() => {
    const el = bodyRef.current;
    if (!el || CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [content]);

  function confirmDeleteNote() {
    deleteNote.mutate(note.id, { onSuccess: onDeleted });
  }

  return (
    <>
      <div className="bg-band text-band-foreground flex min-h-12 items-center gap-1 px-2 sm:gap-3 sm:px-3">
        <OutlinedPlate>
          <StickyNoteIcon className="size-4" />
        </OutlinedPlate>
        <NoteSwitcher current={note.id} notes={notes} onPick={onPick} />
        <span
          aria-live="polite"
          className="font-condensed text-band-muted ml-auto shrink-0 px-1 text-[13px] font-semibold tracking-[0.04em] uppercase"
        >
          {dirty || updateNote.isPending ? "Saving…" : "Saved"}
        </span>
        <NewNoteButton onNew={onNew} pending={newPending} />
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          aria-label="Delete note"
          className="text-band-muted hover:text-band-foreground focus-visible:ring-band-foreground grid min-h-11 min-w-11 place-items-center rounded-sm outline-none hover:bg-white/[0.08] focus-visible:ring-2"
        >
          <Trash2Icon className="size-4" aria-hidden />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-4 pt-5 pb-8 sm:px-10 sm:pt-8">
        {/* The seam under the title lights Focus Blue while either field
            has focus — the borderless fields' visible focus state. */}
        <div className="group/fields mx-auto flex w-full max-w-[72ch] flex-1 flex-col">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled note"
            aria-label="Note title"
            autoFocus={autoFocusTitle}
            className="placeholder:text-muted-foreground/70 w-full bg-transparent text-[1.75rem] leading-tight font-semibold caret-[var(--ring)] outline-none"
          />
          <div
            aria-hidden
            className="bg-border group-focus-within/fields:bg-ring my-4 h-px transition-colors"
          />
          <textarea
            ref={bodyRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write in markdown…"
            aria-label="Note content"
            className="placeholder:text-muted-foreground [field-sizing:content] min-h-[50vh] w-full flex-1 resize-none overflow-hidden bg-transparent text-base leading-relaxed caret-[var(--ring)] outline-none"
          />
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this note?"
        description="This permanently deletes the note. This action cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDeleteNote}
      />
    </>
  );
}
