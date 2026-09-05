"use client";

import { useMemo } from "react";

import { renderMarkdown } from "@/lib/markdown";

/**
 * Sanitized Markdown preview with clickable checklist items (FR-N1/N2).
 * Click delegation maps a clicked checkbox to its 0-based checklist index.
 */
export function MarkdownView({
  markdown,
  onToggleItem,
}: {
  markdown: string;
  onToggleItem: (itemIndex: number) => void;
}) {
  const html = useMemo(() => renderMarkdown(markdown), [markdown]);

  function onClick(e: React.MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (!(target instanceof HTMLInputElement) || target.type !== "checkbox") {
      return;
    }
    e.preventDefault();
    const boxes = e.currentTarget.querySelectorAll('input[type="checkbox"]');
    const index = Array.from(boxes).indexOf(target);
    if (index !== -1) onToggleItem(index);
  }

  return (
    // react/no-danger is not enabled here; the HTML is DOMPurify-sanitized.
    <div
      onClick={onClick}
      className="prose-invert [&_a]:text-primary [&_code]:bg-muted rounded-md border px-3 py-2 text-[13px] leading-relaxed [&_a]:underline [&_code]:rounded [&_code]:px-1 [&_code]:text-[11px] [&_h1]:mt-3 [&_h1]:mb-1 [&_h1]:text-sm [&_h1]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:text-sm [&_h2]:font-semibold [&_li]:my-0.5 [&_li_input]:mr-1.5 [&_li_input]:size-3.5 [&_li_input]:cursor-pointer [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1.5 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
