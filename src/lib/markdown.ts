import DOMPurify from "dompurify";
import { marked } from "marked";

// FR-N1/N2: notes are Markdown, rendered sanitized. Checklist items
// (`- [ ]` / `- [x]`) are toggled by rewriting the source line.

marked.setOptions({ gfm: true, breaks: true });

/** Markdown → sanitized HTML. Checkboxes are enabled (not disabled). */
export function renderMarkdown(markdown: string): string {
  const raw = marked.parse(markdown, { async: false });
  const sanitized = DOMPurify.sanitize(raw);
  // marked renders task-list checkboxes disabled; ours are clickable.
  return sanitized.replace(
    /<input([^>]*?) disabled=""([^>]*?)>/g,
    "<input$1$2>",
  );
}

/**
 * Flip the Nth (0-based) checklist item in the Markdown source.
 * Returns the source unchanged when the index is out of range.
 */
export function toggleChecklistItem(
  markdown: string,
  itemIndex: number,
): string {
  let seen = 0;
  return markdown
    .split("\n")
    .map((line) => {
      const match = line.match(/^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\].*)$/);
      if (!match) return line;
      if (seen++ !== itemIndex) return line;
      const [, prefix, mark, suffix] = match;
      return `${prefix}${mark === " " ? "x" : " "}${suffix}`;
    })
    .join("\n");
}

/** Count checklist items (drives the "n/m" summary in the sheet). */
export function countChecklist(markdown: string): {
  done: number;
  total: number;
} {
  const items = markdown.match(/^\s*(?:[-*+]|\d+\.)\s+\[[ xX]\]/gm) ?? [];
  return {
    total: items.length,
    done: items.filter((i) => !i.includes("[ ]")).length,
  };
}
