import DOMPurify from "dompurify";
import { Marked } from "marked";

// Task notes and Notes-page notes are Markdown, rendered sanitized.
// Checklist items (`- [ ]` / `- [x]`) are toggled by rewriting the source
// line. Math ($…$, $$…$$, ```math) renders through the parser in
// markdown-math.ts, which loads KaTeX only for notes that contain math.

export const MARKDOWN_OPTIONS = { gfm: true, breaks: true } as const;

const plainParser = new Marked(MARKDOWN_OPTIONS);

// Links in notes open in a new tab, so a click never leaves the app.
// Registered on first render, not at import: this module is also imported
// on the server (checklist helpers), where DOMPurify has no DOM or hooks.
let linkHookAdded = false;
function addLinkHook() {
  if (linkHookAdded) return;
  linkHookAdded = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A" && node.getAttribute("href")) {
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer");
    }
  });
}

/** Whether a note might contain math, so the math parser is worth
 *  loading. Cheap and generous: the parser decides what really is. */
export function hasMath(markdown: string): boolean {
  return markdown.includes("$") || /^\s*```math/m.test(markdown);
}

/**
 * Markdown → sanitized HTML. Checkboxes are enabled (not disabled). Pass
 * the math parser to render formulas; without it, `$…$` stays text.
 */
export function renderMarkdown(
  markdown: string,
  parser: Marked = plainParser,
): string {
  addLinkHook();
  const raw = parser.parse(markdown, { async: false });
  const sanitized = DOMPurify.sanitize(raw, {
    // DOMPurify drops KaTeX's <annotation> tag (an mXSS risk) but keeps
    // its text, which would make screen readers read the TeX source too.
    // Drop the text with it.
    ADD_FORBID_CONTENTS: ["annotation"],
  });
  // marked renders task-list checkboxes disabled; ours are clickable.
  return sanitized.replace(
    /<input([^>]*?) disabled=""([^>]*?)>/g,
    "<input$1$2>",
  );
}

// A checklist line: optional quote markers, a list marker, then [ ] / [x].
const CHECKLIST_LINE =
  /^(\s*(?:>\s*)*(?:[-*+]|\d+\.)\s+\[)([ xX])(\](?:\s.*)?)$/;
// A fence opener/closer: up to 3 spaces (after any quote markers), then
// three or more backticks or tildes.
const FENCE = /^\s*(?:>\s*)*\s{0,3}(`{3,}|~{3,})/;

/**
 * Line numbers of the checklist items, in document order: the same items
 * that render as checkboxes. Lines inside fenced code blocks are skipped,
 * because marked renders them as code, not checkboxes; counting them would
 * shift every later index and tick the wrong line.
 */
function checklistLines(lines: string[]): number[] {
  const found: number[] = [];
  let fence: string | null = null;
  lines.forEach((line, i) => {
    const marker = line.match(FENCE)?.[1];
    if (fence) {
      // A fence closes on the same character, at least as long.
      if (marker && marker[0] === fence[0] && marker.length >= fence.length) {
        fence = null;
      }
      return;
    }
    if (marker) {
      fence = marker;
      return;
    }
    if (CHECKLIST_LINE.test(line)) found.push(i);
  });
  return found;
}

/**
 * Flip the Nth (0-based) checklist item in the Markdown source.
 * Returns the source unchanged when the index is out of range.
 */
export function toggleChecklistItem(
  markdown: string,
  itemIndex: number,
): string {
  const lines = markdown.split("\n");
  const target = checklistLines(lines)[itemIndex];
  if (target === undefined) return markdown;
  lines[target] = lines[target].replace(
    CHECKLIST_LINE,
    (_, prefix: string, mark: string, suffix: string) =>
      `${prefix}${mark === " " ? "x" : " "}${suffix}`,
  );
  return lines.join("\n");
}

/** Count checklist items (drives the "n/m" summary in the sheet). */
export function countChecklist(markdown: string): {
  done: number;
  total: number;
} {
  const lines = markdown.split("\n");
  const items = checklistLines(lines).map((i) => lines[i]);
  return {
    total: items.length,
    done: items.filter((line) => !CHECKLIST_LINE.exec(line)![2].includes(" "))
      .length,
  };
}
