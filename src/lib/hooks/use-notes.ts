"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { createNote, deleteNote, listNotes, updateNote } from "@/lib/data";
import type { Note, NotePatch } from "@/lib/data";

export const noteKeys = {
  all: ["notes"] as const,
};

export function useNotes() {
  return useQuery({
    queryKey: noteKeys.all,
    queryFn: () => listNotes(),
    retry: 1,
  });
}

/** Pure cache helper — patch one note in a cached list (optimistic updates). */
export function applyNotePatch(
  notes: Note[] | undefined,
  id: string,
  patch: NotePatch,
): Note[] | undefined {
  return notes?.map((n) => (n.id === id ? { ...n, ...patch } : n));
}

function useInvalidatingMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: noteKeys.all }),
  });
}

export function useCreateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => createNote(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: noteKeys.all }),
  });
}

export function useUpdateNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: string; patch: NotePatch }) =>
      updateNote(args.id, args.patch),
    onMutate: async (args) => {
      await queryClient.cancelQueries({ queryKey: noteKeys.all });
      const previous = queryClient.getQueryData<Note[]>(noteKeys.all);
      queryClient.setQueryData<Note[]>(noteKeys.all, (old) =>
        applyNotePatch(old, args.id, args.patch),
      );
      return { previous };
    },
    onError: (_error, _args, context) => {
      if (context?.previous) {
        queryClient.setQueryData(noteKeys.all, context.previous);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: noteKeys.all }),
  });
}

export function useDeleteNote() {
  return useInvalidatingMutation((id: string) => deleteNote(id));
}
