// Run with `npm test`. Both boards («/» and /tasks) have thugga's original look (commit d9ba140: blue gradient page
// with noise, white rounded cards, Gilroy, UFE blue #0B63F6 / light blue for Azaa AI) on their current layout and data,
// from ONE set of tokens and classes. Colours come only from the --color-home-* tokens in dashboard.css, and every text
// pair reaches 4.5:1.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const css = read("src/app/dashboard.css");

const token = (name) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})\\b`))?.[1]?.toLowerCase() ?? null;

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const belowAA = (pairs) => pairs.filter(([fg, bg]) => contrast(fg, bg) < 4.5).map(([fg, bg]) => `${fg} on ${bg} (${contrast(fg, bg).toFixed(2)})`);

const HOME_FILES = [
  "src/app/page.tsx",
  "src/app/loading.tsx",
  "src/app/error.tsx",
  ...["HomeTopBar", "HomeHero", "OpenRequests", "DecidedBy", "FlowChart", "Breakdown"].map((n) => `src/components/${n}.tsx`),
];
const TASKS_FILES = [
  "src/app/tasks/page.tsx",
  "src/app/tasks/TasksShell.tsx",
  "src/app/tasks/loading.tsx",
  "src/app/tasks/error.tsx",
  ...["TvShell", "TvTopBar", "TvFilterBar", "TvHero", "TvLanes", "TvLate", "TvPeople", "TvPersonTasks", "TvSystems", "Rotator", "PersonMenu", "StackBar", "Avatar"].map(
    (n) => `src/components/tv/${n}.tsx`,
  ),
  ...["UfeBand", "Segmented", "Card", "TaskRow", "StatusSelect", "AssigneeCards", "LateList", "PeopleSummary", "ProjectProgress", "TaskSummary", "TaskFilters", "TasksHeader", "BoardBackground"].map(
    (n) => `src/components/${n}.tsx`,
  ),
];

/** Loose hex colours in a source file (colours must be tokens). */
const looseHex = (source) => source.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b/g) ?? [];
/** Any use of the home look: its gradient, font or colour tokens. */
const usesHomeLook = (source) => /\bhome-bg\b|\bfont-home\b|\b(?:bg|text|from|to|ring|border|shadow)-home-/.test(source);
/** The home widgets the page renders, in order. */
const WIDGETS = ["HomeTopBar", "HomeHero", "OpenRequests", "DecidedBy", "FlowChart", "Breakdown", "KpiGrid", "WeeklyChart", "DayCalendar", "UfeBand"];
const widgetsInOrder = (source) => [...source.matchAll(/<([A-Z]\w+)\b/g)].map((m) => m[1]).filter((n) => WIDGETS.includes(n));

test("home page uses the original look: blue gradient, noise, Gilroy", () => {
  const main = read("src/app/page.tsx").match(/<main className="([^"]+)"/)[1];
  assert.match(main, /\bhome-bg\b/);
  assert.match(main, /\bfont-home\b/);
  assert.match(read("src/app/page.tsx"), /<BoardBackground \/>/);
  assert.match(read("src/components/BoardBackground.tsx"), /className="noise /);
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6].map((i) => token(`home-bg-${i}`)),
    ["#1a2c6e", "#0e1e52", "#0a1740", "#24398a", "#5c7bc8", "#afc2e9"],
  );
  assert.match(css, /\.home-bg\s*\{\s*background:\s*linear-gradient\(\s*180deg,\s*var\(--color-home-bg-1\) 0%/);
  assert.match(css, /--font-home:\s*var\(--font-gilroy\)/);
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /GIP-Bold\.otf/);
  assert.match(layout, /variable: "--font-gilroy"/);
  assert.equal(token("home-blue"), "#0b63f6");
  assert.equal(token("home-ai"), "#8fbafb");
});

test("home text colours reach 4.5:1 on the white cards, the gradient's top and the blue boxes", () => {
  const white = "#ffffff";
  assert.deepEqual(
    belowAA([
      ...["home-ink", "home-muted", "home-blue", "done", "late", "amber"].map((n) => [token(n), white]),
      ...[1, 2, 3, 4].flatMap((i) => ["home-on-dark-muted", "home-warn-text"].map((n) => [token(n), token(`home-bg-${i}`)])),
      ...[1, 2, 3, 4].map((i) => [white, token(`home-bg-${i}`)]),
      [white, token("home-blue")], // «Өнөөдөр» box, chosen period
      [white, token("home-bg-2")], // the list view's page
      [token("home-on-dark-muted"), token("home-bg-2")],
      [token("home-blue"), token("home-blue-soft")], // status pill: хийгдэж буй
      [token("done"), token("home-green-soft")], // дууссан
      [token("amber"), token("home-amber-soft")], // хянаж байна
      [token("home-ink"), token("home-line")], // хийх, system chips
      [token("late"), token("late-soft")], // overdue pill
    ]),
    [],
  );
});

test("board components use colour tokens only, no loose hex", () => {
  for (const file of [...HOME_FILES, ...TASKS_FILES]) assert.deepEqual(looseHex(read(file)), [], file);
});

test("home page keeps its layout and widgets", () => {
  const page = read("src/app/page.tsx");
  assert.deepEqual(widgetsInOrder(page), ["HomeTopBar", "HomeHero", "OpenRequests", "DecidedBy", "FlowChart", "Breakdown"]);
  assert.match(page, /grid-cols-\[1040fr_744fr\]/);
  assert.match(page, /\bpx-tv-side py-tv-top\b/);
});

test("/tasks shares the home look: same gradient, background, font and card tokens", () => {
  const tv = read("src/components/tv/TvShell.tsx");
  assert.match(tv, /className="home-bg [^"]*font-home/);
  assert.match(tv, /<BoardBackground \/>/);
  const list = read("src/app/tasks/TasksShell.tsx");
  assert.match(list, /bg-home-bg-2[^"]*font-home|font-home[^"]*bg-home-bg-2/);
  assert.match(list, /<BoardBackground \/>/);
  for (const file of ["src/components/tv/TvHero.tsx", "src/components/tv/TvLate.tsx", "src/components/tv/Rotator.tsx", "src/components/tv/TvSystems.tsx", "src/components/Card.tsx"]) {
    assert.match(read(file), /rounded-\[1\.5em\] bg-raised shadow-home-card/, file);
  }
  // one copy of the shared pieces: the background lives in BoardBackground, the head in UfeBand
  assert.doesNotMatch(read("src/app/page.tsx"), /className="noise /);
  assert.match(read("src/components/HomeTopBar.tsx"), /<UfeBand\b/);
});

test("rejects a board shell without the shared look, or the look applied to every page from the root layout", () => {
  assert.equal(usesHomeLook('<main className="relative h-screen bg-surface font-sans">'), false); // the old /tasks shell
  assert.equal(usesHomeLook('<main className="home-bg font-home">'), true);
  assert.doesNotMatch(read("src/app/layout.tsx"), /<(?:html|body)[^>]*(?:font-home|home-bg)/);
  assert.match(css, /body\s*\{[^}]*font-family:\s*var\(--font-sans\)/);
  for (const file of TASKS_FILES) assert.doesNotMatch(read(file), /\b(?:text|bg|border|ring)-(?:ink|ink-muted|hairline|divider|brand|open|surface|navy|neon)\b/, file); // the old /tasks palette
});

test("rejects the old slate-400 label colour on white (2.56:1)", () => {
  assert.equal(belowAA([["#94a3b8", "#ffffff"]]).length, 1);
  assert.equal(token("home-muted") === "#94a3b8", false);
});

test("rejects a loose hex colour in a component", () => {
  assert.deepEqual(looseHex('className="bg-[#0B63F6] text-[#fff]"'), ["#0B63F6", "#fff"]);
  assert.deepEqual(looseHex('className="bg-home-blue" title={`#${r.number}`}'), []);
});

test("rejects a home page that swaps the widgets for the old KpiGrid / WeeklyChart / DayCalendar or drops one", () => {
  const old = "<Header data={data} /><KpiGrid kpi={data.kpi} /><WeeklyChart /><OpenRequests items={data.open} /><DayCalendar /><Breakdown data={data} />";
  assert.notDeepEqual(widgetsInOrder(old), ["HomeTopBar", "HomeHero", "OpenRequests", "DecidedBy", "FlowChart", "Breakdown"]);
  assert.notDeepEqual(widgetsInOrder("<HomeTopBar /><HomeHero /><OpenRequests /><FlowChart /><Breakdown />"), [
    "HomeTopBar", "HomeHero", "OpenRequests", "DecidedBy", "FlowChart", "Breakdown",
  ]);
});
