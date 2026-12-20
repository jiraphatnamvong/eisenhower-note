"use client";

import {
  EyeIcon,
  PencilLineIcon,
  PlusIcon,
  StickyNoteIcon,
  Trash2Icon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { OutlinedPlate } from "@/components/board/plate";
import type { Note } from "@/lib/data";
import { useDeleteNote, useUpdateNote } from "@/lib/hooks/use-notes";
import { toggleChecklistItem } from "@/lib/markdown";

import { NoteSwitcher } from "./note-switcher";

// The renderer (marked, DOMPurify, and KaTeX when a note has math) loads
// only once Preview is opened.
const MarkdownView = dynamic(
  () => import("@/components/task/markdown-view").then((m) => m.MarkdownView),
  {
    ssr: false,
    loading: () => <p className="text-muted-foreground text-sm">Rendering…</p>,
  },
);

function NewNoteButton({
  onNew,
  pending,
}: {
  onNew: () => void;
  pending: boolean;
}) {
  return (
    // A 36px outlined box; the ::after pad makes the hit area 44px.
    <Button
      variant="band-outline"
      size="band"
      onClick={onNew}
      disabled={pending}
      className="relative min-w-9 px-2 after:absolute after:-inset-1 sm:px-2.5"
    >
      <PlusIcon aria-hidden />
      <span className="sr-only sm:not-sr-only">New note</span>
    </Button>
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
  // Writing is the default; Preview shows formatting, math and clickable
  // checklists.
  const [preview, setPreview] = useState(false);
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
          className="caps text-band-muted ml-auto shrink-0 px-1 text-[13px] font-semibold"
        >
          {dirty || updateNote.isPending ? "Saving…" : "Saved"}
        </span>
        <Button
          variant="band-ghost"
          size="band-icon"
          onClick={() => setPreview((v) => !v)}
          aria-label={preview ? "Edit" : "Preview"}
          title={preview ? "Back to writing" : "Preview formatting and math"}
        >
          {preview ? <PencilLineIcon aria-hidden /> : <EyeIcon aria-hidden />}
        </Button>
        <NewNoteButton onNew={onNew} pending={newPending} />
        <Button
          variant="band-ghost"
          size="band-icon"
          onClick={() => setConfirmDelete(true)}
          aria-label="Delete note"
        >
          <Trash2Icon aria-hidden />
        </Button>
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
            className="placeholder:text-muted-foreground/70 w-full bg-transparent text-[1.75rem] leading-snug font-semibold caret-[var(--ring)] outline-none"
          />
          <div
            aria-hidden
            className="bg-border group-focus-within/fields:bg-ring my-4 h-px transition-colors"
          />
          {preview ? (
            <div className="min-h-[50vh] flex-1">
              {content.trim() ? (
                <MarkdownView
                  markdown={content}
                  size="page"
                  // A tick edits the text, which autosaves like typing.
                  onToggleItem={(index) =>
                    setContent((c) => toggleChecklistItem(c, index))
                  }
                />
              ) : (
                <p className="text-muted-foreground text-base">
                  Nothing to preview yet.
                </p>
              )}
            </div>
          ) : (
            <textarea
              ref={bodyRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write in markdown…"
              aria-label="Note content"
              className="placeholder:text-muted-foreground [field-sizing:content] min-h-[50vh] w-full flex-1 resize-none overflow-hidden bg-transparent text-base leading-relaxed caret-[var(--ring)] outline-none"
            />
          )}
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
