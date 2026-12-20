import { describe, expect, it } from "vitest";

import {
  countChecklist,
  renderMarkdown,
  toggleChecklistItem,
} from "./markdown";

describe("toggleChecklistItem", () => {
  const md = "## Prep\n- [ ] gather metrics\n- [x] draft outline\n- [ ] review";

  it("checks an unchecked item by index", () => {
    expect(toggleChecklistItem(md, 0)).toContain("- [x] gather metrics");
  });

  it("unchecks a checked item", () => {
    expect(toggleChecklistItem(md, 1)).toContain("- [ ] draft outline");
  });

  it("toggles only the targeted item", () => {
    const out = toggleChecklistItem(md, 2);
    expect(out).toContain("- [ ] gather metrics");
    expect(out).toContain("- [x] draft outline");
    expect(out).toContain("- [x] review");
  });

  it("returns the source unchanged for out-of-range indexes", () => {
    expect(toggleChecklistItem(md, 9)).toBe(md);
  });

  it("supports ordered lists and other bullet markers", () => {
    expect(toggleChecklistItem("1. [ ] a\n* [ ] b", 1)).toBe(
      "1. [ ] a\n* [x] b",
    );
  });

  it("leaves non-checklist list items alone", () => {
    expect(toggleChecklistItem("- just a bullet", 0)).toBe("- just a bullet");
  });
});

describe("renderMarkdown", () => {
  it("renders basic markdown", () => {
    expect(renderMarkdown("# Hi\n\nsome **bold** text")).toContain(
      "<strong>bold</strong>",
    );
  });

  it("renders enabled task-list checkboxes", () => {
    const html = renderMarkdown("- [ ] thing");
    expect(html).toContain('type="checkbox"');
    expect(html).not.toContain("disabled");
  });

  it("strips scripts and event handlers (sanitized)", () => {
    const html = renderMarkdown(
      '<script>alert(1)</script><img src=x onerror="alert(2)">',
    );
    expect(html).not.toContain("script");
    expect(html).not.toContain("onerror");
  });
});

describe("countChecklist", () => {
  it("counts done/total", () => {
    expect(countChecklist("- [ ] a\n- [x] b\nplain line")).toEqual({
      done: 1,
      total: 2,
    });
    expect(countChecklist("no items")).toEqual({ done: 0, total: 0 });
  });
});

describe("checklist indexes match the rendered checkboxes", () => {
  const boxes = (md: string) =>
    (renderMarkdown(md).match(/type="checkbox"/g) ?? []).length;

  it.each([
    ["a fenced code block", "- [ ] real\n\n```\n- [ ] code\n```\n- [ ] after"],
    ["a tilde fence", "~~~md\n- [x] code\n~~~\n- [ ] real"],
    ["a longer fence", "````\n```\n- [ ] code\n```\n````\n- [ ] real"],
    ["a blockquote", "> - [ ] quoted\n- [x] plain"],
    ["nested items", "- [ ] parent\n  - [x] child\n    - [ ] grandchild"],
    ["no space after the box", "- [ ]nope\n- [ ] yes"],
    ["ordered lists", "1. [ ] one\n2. [x] two"],
  ])("with %s", (_, md) => {
    expect(countChecklist(md).total).toBe(boxes(md));
  });

  it("skips code when toggling, so the clicked box is the one that flips", () => {
    const md = "```\n- [ ] code\n```\n- [ ] real";
    expect(toggleChecklistItem(md, 0)).toBe("```\n- [ ] code\n```\n- [x] real");
  });

  it("toggles an item inside a blockquote", () => {
    expect(toggleChecklistItem("> - [ ] quoted", 0)).toBe("> - [x] quoted");
  });

  it("counts done items outside code only", () => {
    expect(countChecklist("- [x] a\n```\n- [x] b\n```\n- [ ] c")).toEqual({
      done: 1,
      total: 2,
    });
  });
});
