"use client";

import type { Marked } from "marked";
import { useEffect, useMemo, useState } from "react";

import { hasMath, renderMarkdown } from "@/lib/markdown";
import { cn } from "@/lib/utils";

// KaTeX (about 80 KB with its CSS) loads once, the first time a note with
// math is shown; notes without math never pay for it.
let mathParserPromise: Promise<Marked> | null = null;
function loadMathParser(): Promise<Marked> {
  mathParserPromise ??= Promise.all([
    import("@/lib/markdown-math"),
    import("katex/dist/katex.min.css"),
  ]).then(([m]) => m.mathParser);
  return mathParserPromise;
}

const SIZES = {
  // The task sheet: a compact framed box.
  sheet:
    "rounded-md border px-3 py-2 text-[13px] [&_code]:text-[11px] [&_h1]:text-sm [&_h2]:text-sm [&_h3]:text-sm",
  // The Notes page: reading size, no frame.
  page: "text-base [&_code]:text-[13px] [&_h1]:text-xl [&_h2]:text-lg [&_h3]:text-base",
} as const;

/**
 * Sanitized Markdown preview with clickable checklist items and math.
 * Click delegation maps a clicked checkbox to its 0-based checklist index.
 */
export function MarkdownView({
  markdown,
  onToggleItem,
  size = "sheet",
}: {
  markdown: string;
  onToggleItem: (itemIndex: number) => void;
  size?: keyof typeof SIZES;
}) {
  const needsMath = hasMath(markdown);
  const [mathParser, setMathParser] = useState<Marked | null>(null);
  useEffect(() => {
    if (!needsMath || mathParser) return;
    let live = true;
    void loadMathParser().then((parser) => {
      if (live) setMathParser(() => parser);
    });
    return () => {
      live = false;
    };
  }, [needsMath, mathParser]);

  // Until KaTeX arrives, math shows as its source text for a moment.
  const html = useMemo(
    () =>
      renderMarkdown(
        markdown,
        needsMath && mathParser ? mathParser : undefined,
      ),
    [markdown, needsMath, mathParser],
  );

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
      className={cn(
        "leading-relaxed break-words",
        // Text, headings, lists, checklists.
        "[&_h1]:mt-3 [&_h1]:mb-1 [&_h1]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1 [&_h2]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-semibold [&_hr]:my-3 [&_li]:my-0.5 [&_li_input]:mr-1.5 [&_li_input]:size-3.5 [&_li_input]:cursor-pointer [&_li:has(>input[type=checkbox])]:-ml-5 [&_li:has(>input[type=checkbox])]:list-none [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1.5 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5",
        // Links, quotes, code.
        "[&_a]:text-primary [&_blockquote]:text-muted-foreground [&_code]:bg-muted [&_pre]:bg-muted [&_a]:underline [&_a]:underline-offset-2 [&_blockquote]:my-2 [&_blockquote]:border-l [&_blockquote]:pl-3 [&_code]:rounded-[3px] [&_code]:px-1 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-[4px] [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
        // Tables: ruled, like the boards (seams, not stripes).
        "[&_th]:bg-muted [&_table]:my-2 [&_table]:block [&_table]:max-w-full [&_table]:border-collapse [&_table]:overflow-x-auto [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_th]:font-semibold",
        // Display math scrolls sideways instead of overflowing the box.
        "[&_.math-display]:my-2 [&_.math-display]:overflow-x-auto [&_.math-display]:overflow-y-hidden [&_.math-display_.katex-display]:my-0",
        SIZES[size],
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
