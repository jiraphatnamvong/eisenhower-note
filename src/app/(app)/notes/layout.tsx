import { NotesScreen } from "@/components/notes/notes-screen";

export const metadata = { title: "Notes" };

/** /notes and /notes/<id> share one screen: it lives here, in the layout,
 *  so opening another note doesn't remount it. The pages render nothing. */
export default function NotesLayout({ children }: LayoutProps<"/notes">) {
  return (
    <>
      <NotesScreen />
      {children}
    </>
  );
}
