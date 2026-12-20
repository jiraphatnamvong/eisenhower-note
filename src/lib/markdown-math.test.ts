import { describe, expect, it } from "vitest";

import { countChecklist, hasMath, renderMarkdown } from "./markdown";
import { mathParser } from "./markdown-math";

const render = (md: string) => renderMarkdown(md, mathParser);
const isMath = (html: string) => html.includes('class="katex');

describe("math in notes", () => {
  it("renders inline math", () => {
    const html = render("Area is $\\pi r^2$, roughly.");
    expect(isMath(html)).toBe(true);
    expect(html).toContain("<math");
  });

  it.each([
    "$5 and $10",
    "I paid $5, you paid $10.",
    "between $5 and $10 each",
    "x$a$y",
    "a lone $ sign",
  ])("leaves prices and stray dollars as text: %s", (md) => {
    expect(isMath(render(md))).toBe(false);
  });

  it("leaves $ inside code alone", () => {
    expect(isMath(render("use `$x$` here"))).toBe(false);
    expect(isMath(render("```\n$x$\n```"))).toBe(false);
  });

  it("renders $$ blocks and ```math fences as display math", () => {
    for (const md of ["$$\n\\frac{a}{b}\n$$", "```math\n\\sum_i x_i\n```"]) {
      const html = render(md);
      expect(html).toContain("katex-display");
      expect(html).toContain('class="math-display"');
    }
  });

  it("renders display math inside a paragraph's flow", () => {
    expect(render("Before\n$$\nx\n$$\nafter")).toContain("katex-display");
  });

  it("keeps TeX source out of the MathML (no double reading)", () => {
    const html = render("$E=mc^2$");
    expect(html).not.toContain("<annotation");
    expect(html).not.toContain("E=mc^2");
  });

  it("blocks links and HTML smuggled into math", () => {
    const href = render("$\\href{javascript:alert(1)}{x}$");
    expect(href).not.toContain("javascript:");
    const img = render(
      "$<img src=x onerror=alert(1)>$ and $\\htmlClass{x}{y}$",
    );
    expect(img).not.toContain("onerror");
    expect(img).not.toContain("<img");
  });

  it("stops runaway macros instead of hanging", () => {
    expect(render("$\\def\\a{\\a\\a}\\a$")).toContain("katex-error");
  });

  it("renders math next to Thai text", () => {
    const html = render("ค่า $x^2$ คือพื้นที่");
    expect(isMath(html)).toBe(true);
    expect(html).toContain("ค่า");
  });

  it("keeps checklists working with math in them", () => {
    const md = "- [ ] solve $x^2 = 4$\n- [x] check $5 total";
    const boxes = (render(md).match(/type="checkbox"/g) ?? []).length;
    expect(boxes).toBe(countChecklist(md).total);
  });

  it("knows which notes may need math", () => {
    expect(hasMath("plain text")).toBe(false);
    expect(hasMath("costs $5")).toBe(true);
    expect(hasMath("```math\nx\n```")).toBe(true);
  });
});

describe("links", () => {
  it("open in a new tab without access to the opener", () => {
    const html = renderMarkdown("[site](https://example.com)");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});
