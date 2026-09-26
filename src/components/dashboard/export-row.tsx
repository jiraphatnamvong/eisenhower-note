"use client";

import { format } from "date-fns";
import {
  DownloadIcon,
  FileJsonIcon,
  FileTextIcon,
  UploadIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { exportIcs, exportJson, exportMarkdown, importJson } from "@/lib/data";

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ExportRow({
  fileRef,
  onImported,
}: {
  fileRef: React.RefObject<HTMLInputElement | null>;
  onImported: () => Promise<void>;
}) {
  async function onExport(kind: "json" | "md" | "ics") {
    try {
      const stamp = format(new Date(), "yyyy-MM-dd");
      if (kind === "json") {
        download(await exportJson(), `eisenhower-note-${stamp}.json`);
      } else if (kind === "md") {
        download(await exportMarkdown(), `eisenhower-note-${stamp}.md`);
      } else {
        download(await exportIcs(), `eisenhower-note-${stamp}.ics`);
      }
      toast.success("Export downloaded.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed.");
    }
  }

  async function onImport(file: File) {
    try {
      await importJson(await file.text());
      await onImported();
      toast.success("Import complete — your data was restored.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed.");
    }
  }

  const button = "min-h-9 max-sm:min-h-11";
  return (
    <section
      aria-labelledby="export-heading"
      className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 lg:col-span-2"
    >
      <h2
        id="export-heading"
        className="font-condensed text-muted-foreground text-[13px] font-bold tracking-[0.04em] uppercase"
      >
        Export & backup
      </h2>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          className={button}
          onClick={() => onExport("json")}
        >
          <FileJsonIcon data-icon="inline-start" />
          JSON
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={button}
          onClick={() => onExport("md")}
        >
          <FileTextIcon data-icon="inline-start" />
          Markdown
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={button}
          onClick={() => onExport("ics")}
        >
          <DownloadIcon data-icon="inline-start" />
          Calendar (.ics)
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={button}
          onClick={() => fileRef.current?.click()}
        >
          <UploadIcon data-icon="inline-start" />
          Import JSON
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          className="hidden"
          aria-label="Import JSON export"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onImport(file);
            e.target.value = "";
          }}
        />
      </div>
      <p className="text-muted-foreground w-full text-xs sm:ml-auto sm:w-auto">
        JSON is full-fidelity and re-importable. ICS covers this week + the next
        4 (recurring blocks as repeating events).
      </p>
    </section>
  );
}
