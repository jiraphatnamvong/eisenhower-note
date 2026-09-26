"use client";

import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  DownloadIcon,
  FileJsonIcon,
  FileTextIcon,
  UploadIcon,
} from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { exportIcs, exportJson, exportMarkdown, importJson } from "@/lib/data";

// FR-P1 / FR-C6: each export builds a Blob and downloads it as
// eisenhower-note-<date>.<ext>.
const EXPORTS = [
  { label: "JSON", icon: FileJsonIcon, ext: "json", build: exportJson },
  { label: "Markdown", icon: FileTextIcon, ext: "md", build: exportMarkdown },
  {
    label: "Calendar (.ics)",
    icon: DownloadIcon,
    ext: "ics",
    build: exportIcs,
  },
] as const;

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Export & backup: a quiet footer row on the dashboard. */
export function ExportRow() {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  async function onExport(item: (typeof EXPORTS)[number]) {
    try {
      const stamp = format(new Date(), "yyyy-MM-dd");
      download(await item.build(), `eisenhower-note-${stamp}.${item.ext}`);
      toast.success("Export downloaded.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed.");
    }
  }

  async function onImport(file: File) {
    try {
      await importJson(await file.text());
      await queryClient.invalidateQueries();
      toast.success("Import complete — your data was restored.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Import failed.");
    }
  }

  const buttonClass = "min-h-9 max-sm:min-h-11";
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
        {EXPORTS.map((item) => (
          <Button
            key={item.ext}
            variant="outline"
            size="sm"
            className={buttonClass}
            onClick={() => onExport(item)}
          >
            <item.icon data-icon="inline-start" />
            {item.label}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="sm"
          className={buttonClass}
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
