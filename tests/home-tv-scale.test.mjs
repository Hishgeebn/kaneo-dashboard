// Run with `npm test`. The home page «/» is read on a TV from far away, so every size must scale with
// `.home-tv` (1em follows the screen); fixed px text classes would stay tiny on a 4K screen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const HOME_FILES = [
  "src/app/page.tsx",
  ...["Header", "KpiGrid", "TodayCard", "TodayPie", "Card", "OpenRequests", "PageCycle", "Breakdown", "RefreshButton", "LiveStatus"].map(
    (name) => `src/components/${name}.tsx`,
  ),
];

/** Fixed-size text classes (Tailwind text-xs…text-lg, text-base, text-[NNpx]) found in the source. */
function fixedTextSizes(source) {
  return source.match(/\btext-(?:xs|sm|base|lg|\[\d+(?:\.\d+)?px\])(?![\w-])/g) ?? [];
}

test("home page main element has home-tv, and .home-tv scales with min(1vw, 1.7778vh)", () => {
  assert.match(read("src/app/page.tsx"), /<main className="home-tv /);
  const css = read("src/app/globals.css");
  assert.match(css, /\.home-tv\s*\{[^}]*font-size:\s*min\(1vw, 1\.7778vh\)/);
});

test("rejects fixed px text sizes: the checker flags text-sm and text-[24px]", () => {
  assert.deepEqual(fixedTextSizes('className="text-sm"'), ["text-sm"]);
  assert.deepEqual(fixedTextSizes('className="p-2 text-[24px] font-bold"'), ["text-[24px]"]);
  assert.deepEqual(fixedTextSizes('className="text-[1.2em] text-slate-500 text-[0.875rem]"'), []);
});

test("home page components have no fixed px text sizes", () => {
  for (const file of HOME_FILES) assert.deepEqual(fixedTextSizes(read(file)), [], file);
});

/** Widgets that only show what was resolved; the home page is about what is NOT resolved. */
const hasResolvedOnlyWidget = (source) => /\b(?:WeeklyChart|DayCalendar)\b/.test(source);

test("home page renders OpenRequests and no resolved-only widgets", () => {
  const page = read("src/app/page.tsx");
  assert.match(page, /<OpenRequests board=\{data\.open\} \/>/);
  assert.equal(hasResolvedOnlyWidget(page), false);
});

test("rejects a home page that still renders WeeklyChart or DayCalendar", () => {
  assert.equal(hasResolvedOnlyWidget("<WeeklyChart weekly={data.weekly} />"), true);
  assert.equal(hasResolvedOnlyWidget("<DayCalendar month={data.month} />"), true);
  assert.equal(hasResolvedOnlyWidget("<OpenRequests board={data.open} />"), false);
});
