"use client";

import { format } from "date-fns";
import {
  ChevronLeftIcon,
  PlusIcon,
  StickyNoteIcon,
  Trash2Icon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Note } from "@/lib/data";
import {
  useCreateNote,
  useDeleteNote,
  useNotes,
  useUpdateNote,
} from "@/lib/hooks/use-notes";
import { cn } from "@/lib/utils";

/**
 * Notes workspace (FR-N1/N2): list + markdown editor. Desktop shows both
 * panes side by side; phones show the list first and slide into a
 * full-screen editor on selection.
 */
export function NotesClient() {
  const { data: notes } = useNotes();
  const createNote = useCreateNote();
  const searchParams = useSearchParams();
  // Deep link from the command palette (/notes?note=<id>).
  const [selectedId, setSelectedId] = useState<string | null>(
    searchParams.get("note"),
  );

  const selected = notes?.find((n) => n.id === selectedId) ?? null;

  function newNote() {
    createNote.mutate(undefined, {
      onSuccess: (note) => setSelectedId(note.id),
    });
  }

  if (notes && notes.length === 0) {
    return <EmptyNotes onNew={newNote} pending={createNote.isPending} />;
  }

  return (
    <div className="flex min-h-0 flex-1">
      {/* List pane — full width on phones, fixed rail on desktop. */}
      <aside
        className={cn(
          "bg-card w-full flex-col border-r lg:flex lg:w-80 lg:shrink-0",
          selected ? "hidden" : "flex",
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <h2 className="text-sm font-semibold">Notes</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={newNote}
            disabled={createNote.isPending}
            className="min-h-11 lg:min-h-7"
          >
            <PlusIcon aria-hidden />
            New note
          </Button>
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {(notes ?? []).map((note) => (
            <li key={note.id}>
              <button
                type="button"
                onClick={() => setSelectedId(note.id)}
                aria-current={selectedId === note.id ? "true" : undefined}
                className={cn(
                  "hover:bg-muted/60 flex min-h-11 w-full flex-col gap-0.5 border-b px-3 py-2 text-left transition-colors",
                  selectedId === note.id && "bg-primary/10 hover:bg-primary/10",
                )}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium">
                    {note.title.trim() || "Untitled note"}
                  </span>
                  <span className="text-muted-foreground shrink-0 text-xs">
                    {format(new Date(note.updated_at), "MMM d")}
                  </span>
                </span>
                <span className="text-muted-foreground truncate text-xs">
                  {preview(note.content_md)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {/* Editor pane — full screen on phones once a note is open. */}
      <section
        className={cn(
          "min-w-0 flex-1 flex-col",
          selected ? "flex" : "hidden lg:flex",
        )}
      >
        {selected ? (
          <NoteEditor
            key={selected.id}
            note={selected}
            onBack={() => setSelectedId(null)}
            onDeleted={() => setSelectedId(null)}
          />
        ) : (
          <div className="text-muted-foreground flex min-h-0 flex-1 items-center justify-center text-sm">
            Select a note
          </div>
        )}
      </section>
    </div>
  );
}

/** First non-empty line of the body, minus markdown list syntax. */
function preview(contentMd: string): string {
  const line = contentMd
    .split("\n")
    .map((l) => l.replace(/^[-*#>\s]+/, "").trim())
    .find((l) => l.length > 0);
  return line ?? "No additional text";
}

function EmptyNotes({
  onNew,
  pending,
}: {
  onNew: () => void;
  pending: boolean;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 text-center">
      <span className="bg-primary/10 text-primary grid size-10 place-items-center rounded-xl">
        <StickyNoteIcon className="size-5" aria-hidden />
      </span>
      <p className="text-muted-foreground text-sm">
        No notes yet — capture a thought.
      </p>
      <Button onClick={onNew} disabled={pending} className="min-h-11">
        <PlusIcon aria-hidden />
        New note
      </Button>
    </div>
  );
}

function NoteEditor({
  note,
  onBack,
  onDeleted,
}: {
  note: Note;
  onBack: () => void;
  onDeleted: () => void;
}) {
  const updateNote = useUpdateNote();
  const deleteNote = useDeleteNote();
  const [confirmDelete, setConfirmDelete] = useState(false);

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

  function confirmDeleteNote() {
    deleteNote.mutate(note.id, { onSuccess: onDeleted });
  }

  return (
    <>
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          aria-label="Back to notes list"
          className="min-h-11 min-w-11 lg:hidden"
        >
          <ChevronLeftIcon aria-hidden />
        </Button>
        <span
          aria-live="polite"
          className="text-muted-foreground ml-auto text-xs"
        >
          {dirty || updateNote.isPending ? "Saving…" : "Saved"}
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setConfirmDelete(true)}
          aria-label="Delete note"
          className="text-muted-foreground hover:text-destructive min-h-11 min-w-11"
        >
          <Trash2Icon aria-hidden />
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-4 py-3">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Untitled note"
          aria-label="Note title"
          className="border-0 px-0 text-lg font-semibold shadow-none focus-visible:ring-0"
        />
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write in markdown…"
          aria-label="Note content"
          className="min-h-0 flex-1 resize-none border-0 px-0 font-mono text-sm shadow-none focus-visible:ring-0"
        />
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
