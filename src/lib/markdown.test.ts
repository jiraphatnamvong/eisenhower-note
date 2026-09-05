import { describe, expect, it } from "vitest";

import {
  countChecklist,
  renderMarkdown,
  toggleChecklistItem,
} from "./markdown";

describe("toggleChecklistItem (FR-N2)", () => {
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

describe("renderMarkdown (FR-N1)", () => {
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
