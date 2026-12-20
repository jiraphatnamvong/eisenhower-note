import katex from "katex";
import { Marked, type TokenizerAndRendererExtension } from "marked";

import { MARKDOWN_OPTIONS } from "./markdown";

// Math in notes, the way Notion, Obsidian and GitHub write it: $…$ inline,
// $$…$$ on their own lines (or a ```math fence) for a display formula.
// Rules follow marked-katex-extension's standard mode, so prices stay text:
// an opening $ must start the text or follow whitespace, and a closing $
// must be followed by whitespace, punctuation or the end. "$5 and $10" is
// not math; "$x^2$," is.

const INLINE =
  /^(\${1,2})(?!\$)((?:\\.|[^\\\n])*?(?:\\.|[^\\\n$]))\1(?=[\s?!.,:;'")\]}]|$)/;
const BLOCK = /^\$\$\n((?:\\[^]|[^\\])+?)\n\$\$(?:\n|$)/;

/** TeX → KaTeX HTML (with MathML for screen readers). Never throws: a
 *  mistake renders as red error text. No \href, \url or HTML commands. */
function tex(source: string, displayMode: boolean): string {
  return katex.renderToString(source, {
    displayMode,
    throwOnError: false,
    trust: false,
    // Thai inside \text{} is fine; don't warn about it.
    strict: "ignore",
    maxSize: 20,
    maxExpand: 1000,
    output: "htmlAndMathml",
  });
}

const display = (source: string) =>
  `<div class="math-display">${tex(source, true)}</div>\n`;

/** Index of the first $ in `src` that can open inline math, if any. */
function inlineStart(src: string): number | undefined {
  for (let i = src.indexOf("$"); i !== -1; i = src.indexOf("$", i + 1)) {
    const opens = i === 0 || /\s/.test(src[i - 1]);
    if (opens && INLINE.test(src.slice(i))) return i;
    // Skip a run of $ so "$$" isn't tried twice.
    while (src[i + 1] === "$") i++;
  }
  return undefined;
}

const inlineMath: TokenizerAndRendererExtension = {
  name: "inlineMath",
  level: "inline",
  start: inlineStart,
  tokenizer(src) {
    const match = INLINE.exec(src);
    if (!match) return undefined;
    return {
      type: "inlineMath",
      raw: match[0],
      text: match[2].trim(),
      displayMode: match[1].length === 2,
    };
  },
  renderer(token) {
    return tex(token.text as string, Boolean(token.displayMode));
  },
};

const blockMath: TokenizerAndRendererExtension = {
  name: "blockMath",
  level: "block",
  start(src) {
    const match = /(^|\n)\$\$\n/.exec(src);
    return match ? match.index + match[1].length : undefined;
  },
  tokenizer(src) {
    const match = BLOCK.exec(src);
    if (!match) return undefined;
    return { type: "blockMath", raw: match[0], text: match[1].trim() };
  },
  renderer(token) {
    return display(token.text as string);
  },
};

/** The Markdown parser with math. Only imported (with KaTeX and its CSS)
 *  when a note contains math. */
export const mathParser = new Marked(MARKDOWN_OPTIONS, {
  extensions: [blockMath, inlineMath],
  renderer: {
    // ```math fences, as on GitHub.
    code(token) {
      return token.lang?.trim() === "math" ? display(token.text) : false;
    },
  },
});
