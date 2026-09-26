"use client";

import { format, isToday } from "date-fns";
import {
  CheckIcon,
  ChevronDownIcon,
  PlusIcon,
  StickyNoteIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Plate } from "@/components/workspace/board";
import type { Note } from "@/lib/data";
import {
  useCreateNote,
  useDeleteNote,
  useNotes,
  useUpdateNote,
} from "@/lib/hooks/use-notes";
import { cn } from "@/lib/utils";

const BAND_GLYPH = "text-band-foreground ring-1 ring-white/40 ring-inset";

/**
 * Notes (FR-N1): one wide writing board. The band is the only chrome — a
 * switcher listing every note, New note, the save state, and delete. The
 * open note lives in the URL (`?note=<id>`, also the palette's deep link),
 * falling back to the most recently edited note.
 */
export function NotesClient() {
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

/** First non-empty line of the body as plain text: list/heading markers
 *  and inline markdown (bold, italics, code, links) stripped. */
function preview(contentMd: string): string {
  const line = contentMd
    .split("\n")
    .map((l) =>
      l
        .replace(/^\s*(?:[-*+>#]+|\d+[.)])\s*/, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[*_`~]/g, "")
        .trim(),
    )
    .find((l) => l.length > 0);
  return line ?? "No additional text";
}

/** Today's edits read as a time, older ones as a date. */
function editedAt(iso: string): string {
  const d = new Date(iso);
  return isToday(d) ? format(d, "HH:mm") : format(d, "MMM d");
}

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

function EmptyNotes({
  onNew,
  pending,
}: {
  onNew: () => void;
  pending: boolean;
}) {
  return (
    <>
      <div className="bg-band text-band-foreground flex min-h-11 items-center gap-3 px-3">
        <Plate className={BAND_GLYPH}>
          <StickyNoteIcon className="size-4" />
        </Plate>
        <h2 className="font-condensed text-[15px] font-bold tracking-[0.04em] uppercase">
          Notes
        </h2>
        <span className="font-condensed ml-auto text-lg font-semibold tabular-nums">
          0
        </span>
      </div>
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

function NoteSwitcher({
  current,
  notes,
  onPick,
}: {
  current: string;
  notes: Note[];
  onPick: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const currentNote = notes.find((n) => n.id === current);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="focus-visible:ring-band-foreground flex min-h-11 min-w-0 items-center gap-2 rounded-sm px-1.5 text-left outline-none hover:bg-white/[0.08] focus-visible:ring-2"
        >
          <span className="font-condensed truncate text-[15px] font-bold tracking-[0.04em] uppercase">
            {currentNote?.title.trim() || "Untitled note"}
          </span>
          <ChevronDownIcon
            className="text-band-muted size-4 shrink-0"
            aria-hidden
          />
          <span className="font-condensed text-band-muted hidden shrink-0 text-[13px] font-semibold tabular-nums sm:inline">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </span>
        </button>
      </PopoverTrigger>
      {/* Flat like every board: a 1px frame and seams, no resting shadow. */}
      <PopoverContent
        align="start"
        collisionPadding={12}
        className="w-[min(24rem,calc(100vw-1.5rem))] gap-0 rounded-[4px] border p-0 shadow-none ring-0"
      >
        <ul className="max-h-[60vh] divide-y overflow-y-auto">
          {notes.map((note) => {
            const isCurrent = note.id === current;
            return (
              <li key={note.id}>
                <button
                  type="button"
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => {
                    onPick(note.id);
                    setOpen(false);
                  }}
                  className={cn(
                    "focus-visible:ring-ring flex min-h-12 w-full items-start gap-2 py-2 pr-3 pl-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset",
                    isCurrent ? "bg-muted" : "hover:bg-muted/60",
                  )}
                >
                  <span className="grid w-4 shrink-0 place-items-center pt-1">
                    {isCurrent && <CheckIcon className="size-4" aria-hidden />}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="flex items-baseline gap-2">
                      <span
                        className={cn(
                          "truncate text-[15px]",
                          isCurrent ? "font-semibold" : "font-medium",
                        )}
                      >
                        {note.title.trim() || "Untitled note"}
                      </span>
                      <span className="font-condensed text-muted-foreground ml-auto shrink-0 text-[13px] font-semibold tabular-nums">
                        {editedAt(note.updated_at)}
                      </span>
                    </span>
                    <span className="text-muted-foreground truncate text-[13px]">
                      {preview(note.content_md)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function NoteEditor({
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
        <Plate className={BAND_GLYPH}>
          <StickyNoteIcon className="size-4" />
        </Plate>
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
