"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CalendarIcon,
  Grid2x2Icon,
  MoonIcon,
  PlusIcon,
  RadarIcon,
  StickyNoteIcon,
  SunIcon,
  ZapIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { searchNotes, searchTasks } from "@/lib/data";
import { useUIStore } from "@/lib/store/ui";

/** ⌘K / Ctrl-K palette: actions + full-text task & note search (FR-P3, FR-N3). */
export function CommandPalette() {
  const paletteOpen = useUIStore((s) => s.paletteOpen);
  const setPaletteOpen = useUIStore((s) => s.setPaletteOpen);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();

  const openTask = useUIStore((s) => s.openTask);
  const requestQuickAddFocus = useUIStore((s) => s.requestQuickAddFocus);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(!useUIStore.getState().paletteOpen);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setPaletteOpen]);

  // 200ms debounce — the ilike query is far under the 300ms budget (FR-N3).
  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 200);
    return () => clearTimeout(t);
  }, [query]);

  const searchEnabled = debounced.trim().length >= 2;
  const { data: results } = useQuery({
    queryKey: ["search", debounced],
    queryFn: () => searchTasks(debounced),
    enabled: searchEnabled,
  });
  const { data: noteResults } = useQuery({
    queryKey: ["search-notes", debounced],
    queryFn: () => searchNotes(debounced),
    enabled: searchEnabled,
  });

  function run(action: () => void) {
    action();
    setPaletteOpen(false);
    setQuery("");
  }

  const q = query.trim().toLowerCase();
  const actions = [
    {
      label: "New task",
      icon: PlusIcon,
      shortcut: "N",
      run: () =>
        run(() => {
          // Capture lives on the matrix page.
          requestQuickAddFocus();
          router.push("/");
        }),
    },
    {
      label: "Go to triage",
      icon: ZapIcon,
      shortcut: "T",
      run: () => run(() => router.push("/triage")),
    },
    {
      label: "Go to matrix",
      icon: Grid2x2Icon,
      shortcut: "M",
      run: () => run(() => router.push("/")),
    },
    {
      label: "Go to notes",
      icon: StickyNoteIcon,
      run: () => run(() => router.push("/notes")),
    },
    {
      label: "Go to calendar",
      icon: CalendarIcon,
      shortcut: "C",
      run: () => run(() => router.push("/calendar")),
    },
    {
      label: "Go to dashboard",
      icon: RadarIcon,
      run: () => run(() => router.push("/dashboard")),
    },
    {
      label: resolvedTheme === "dark" ? "Light theme" : "Dark theme",
      icon: resolvedTheme === "dark" ? SunIcon : MoonIcon,
      shortcut: "",
      run: () =>
        run(() => setTheme(resolvedTheme === "dark" ? "light" : "dark")),
    },
  ].filter((a) => !q || a.label.toLowerCase().includes(q));

  return (
    <CommandDialog
      open={paletteOpen}
      onOpenChange={(v) => {
        setPaletteOpen(v);
        if (!v) setQuery("");
      }}
    >
      <Command shouldFilter={false}>
        <CommandInput
          placeholder="Search tasks, notes, or type a command…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>
            {searchEnabled
              ? "No tasks or notes match."
              : "Type to search tasks and notes."}
          </CommandEmpty>

          {actions.length > 0 && (
            <CommandGroup heading="Actions">
              {actions.map((a) => (
                <CommandItem key={a.label} onSelect={a.run}>
                  <a.icon data-icon="inline-start" />
                  {a.label}
                  {a.shortcut && (
                    <CommandShortcut>{a.shortcut}</CommandShortcut>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {results && results.length > 0 && (
            <CommandGroup heading="Tasks">
              {results.map((task) => (
                <CommandItem
                  key={task.id}
                  value={`task-${task.id}`}
                  onSelect={() => run(() => openTask(task.id))}
                >
                  <span className="truncate">{task.title}</span>
                  <CommandShortcut>
                    {task.status === "done"
                      ? "done"
                      : task.quadrant === 0
                        ? "inbox"
                        : `Q${task.quadrant}`}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {noteResults && noteResults.length > 0 && (
            <CommandGroup heading="Notes">
              {noteResults.map((note) => (
                <CommandItem
                  key={note.id}
                  value={`note-${note.id}`}
                  onSelect={() =>
                    run(() => router.push(`/notes?note=${note.id}`))
                  }
                >
                  <span className="truncate">
                    {note.title || "Untitled note"}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
