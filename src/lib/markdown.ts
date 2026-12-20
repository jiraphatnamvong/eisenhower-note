import DOMPurify from "dompurify";
import { marked } from "marked";

// Task notes are Markdown, rendered sanitized. Checklist items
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
