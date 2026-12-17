---
version: 1
slug: "src-app-welcome-page-tsx"
primary_target: "src/app/welcome/page.tsx"
related_targets: ["src/components/home/home-screen.tsx"]
---

# Homepage (signed-out `/`)

Scope: the public homepage shown at `/` to signed-out visitors (rewritten to `/welcome`). Mode: Persuade.

Audience: everyday people who juggle too many tasks and reach the site from a shared link. Job: understand in seconds what the app does, then try it. Action: **Try the demo** (primary), Create an account / Sign in (secondary). Proof: the product's own mechanism shown working (a board of tasks with times, real screenshots); no invented users, numbers or testimonials. Constraints: Departure Board world unchanged; signal yellow only on committed times and the CTA rules in DESIGN.md; 44px targets; credit line "Built by jiraphatnamvong" + GitHub.

## Direction contract

THESIS: Your day is a departures board: a task leaves only once it has a time. Refuses the category default of a centered hero, three icon cards and a floating screenshot.

OWN-WORLD: The app's Departure Board: enamel navy bands, platform-white ground, white boards on 1px seams, square numbered quadrant plates, yellow plates only on committed times, dashed `--:--` for no time, Archivo Narrow caps with tabular figures, 2–4px corners, no shadows.

STORY: The visitor sees tasks sorted by urgent × important and given times, learns the four quadrants, sees the real app, and presses Try the demo.

FIRST VIEWPORT: 56px navy header band (brand mark + wordmark left, Sign in right). Left 5/12: condensed bold headline "Decide what matters. Commit time to it.", one plain sentence, Try the demo (primary, 44px) and Create an account. Right 7/12: a TODAY board: navy band with date and live clock, five rows of time plate · quadrant plate · title · status remark; the last row is a dashed `--:--` "No time yet". Signature interaction: pressing that row's time gives it a slot; the plate turns yellow and the remark changes, one 200ms motion.

FORM: Station Timetable, #7 on the ordered list, seed key 83b6f2af.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
