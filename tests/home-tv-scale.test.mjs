// Run with `npm test`. The home page «/» is read on a TV from far away, so every size must scale with
// `.home-tv` (1em follows the screen); fixed px text classes would stay tiny on a 4K screen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const HOME_FILES = [
  "src/app/page.tsx",
  ...["Header", "KpiGrid", "AzaaResolutionCard", "Card", "OpenRequests", "AutoScroll", "OpenWeeks", "Breakdown", "RefreshButton", "LiveStatus"].map(
    (name) => `src/components/${name}.tsx`,
  ),
];

/** Fixed-size text classes (Tailwind text-xs…text-lg, text-base, text-[NNpx]) found in the source. */
function fixedTextSizes(source) {
  return source.match(/\btext-(?:xs|sm|base|lg|\[\d+(?:\.\d+)?px\])(?![\w-])/g) ?? [];
}

test("home page main element has home-tv, and .home-tv scales with min(0.94vw, 1.5965vh)", () => {
  assert.match(read("src/app/page.tsx"), /<main className="home-tv /);
  const css = read("src/app/globals.css");
  assert.match(css, /\.home-tv\s*\{[^}]*font-size:\s*min\(0\.94vw, 1\.5965vh\)/);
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
  assert.match(page, /<OpenRequests board=\{data\.open\} periodOpen=\{data\.kpi\.open\} \/>/);
  assert.equal(hasResolvedOnlyWidget(page), false);
});

test("rejects a home page that still renders WeeklyChart or DayCalendar", () => {
  assert.equal(hasResolvedOnlyWidget("<WeeklyChart weekly={data.weekly} />"), true);
  assert.equal(hasResolvedOnlyWidget("<DayCalendar month={data.month} />"), true);
  assert.equal(hasResolvedOnlyWidget("<OpenRequests board={data.open} />"), false);
});

/** Fixed minimum sizes on the home <main> (they cut the page off on a TV browser of 1280×720 or 960×540). */
function fixedMinSizes(source) {
  return source.match(/\bmin-(?:w|h)-(?!0\b)[\w[\].]+/g) ?? [];
}

test("home page fits small TV browsers: no fixed min width/height, scaled on any landscape screen", () => {
  const main = read("src/app/page.tsx").match(/<main className="([^"]+)"/)[1];
  assert.deepEqual(fixedMinSizes(main), []);
  assert.match(read("src/app/globals.css"), /@media \(orientation: landscape\)\s*\{\s*\.home-tv\s*\{\s*font-size:\s*min\(0\.94vw, 1\.5965vh\)/);
});

test("rejects a home page with a fixed min size: the checker flags min-w-7xl and min-h-190", () => {
  assert.deepEqual(fixedMinSizes('className="home-tv min-h-190 min-w-7xl"'), ["min-h-190", "min-w-7xl"]);
  assert.deepEqual(fixedMinSizes('className="min-h-0 min-w-0"'), []);
});

/** In a Stat the label element must come before the number element. */
const labelBeforeNumber = (source) => {
  const label = source.search(/<Label\b/);
  const number = source.search(/tabular-nums/);
  return label >= 0 && number >= 0 && label < number;
};

test("OpenRequests Stat renders label before number", () => {
  const stat = read("src/components/OpenRequests.tsx").match(/function Stat[\s\S]*?\r?\n}\r?\n/)[0];
  assert.equal(labelBeforeNumber(stat), true);
});

test("rejects a Stat that puts the number before the label", () => {
  assert.equal(labelBeforeNumber('<span className="tabular-nums">{value}</span><Label>{label}</Label>'), false);
  assert.equal(labelBeforeNumber('<Label>{label}</Label><span className="tabular-nums">{value}</span>'), true);
});

/** Pages are rotated by PageCycle (removed); the overdue list scrolls manually. */
const importsPageCycle = (source) => /PageCycle/.test(source);

test("OpenRequests uses manual scrolling", () => {
  const source = read("src/components/OpenRequests.tsx");
  assert.match(source, /overflow-y-auto/);
  assert.doesNotMatch(source, /<AutoScroll/);
  assert.equal(importsPageCycle(source), false);
  assert.equal(importsPageCycle(read("src/app/page.tsx")), false);
});

test("rejects a home page that imports PageCycle", () => {
  assert.equal(importsPageCycle('import { PageCycle } from "@/components/PageCycle";'), true);
  assert.equal(importsPageCycle('import { AutoScroll } from "./AutoScroll";'), false);
});

/** Class list of the «Өнөөдөр» box (the element marked data-today) in Header source, or null. */
function todayBoxClasses(source) {
  return source.match(/data-today[^>]*className="([^"]+)"/)?.[1] ?? null;
}
/** True when the box fills the free header width instead of hugging its content. */
const todayBoxIsLong = (cls) => cls !== null && /\bflex-1\b/.test(cls) && !/\bshrink-0\b/.test(cls);

test("the «Өнөөдөр» box fits its content instead of filling the header", () => {
  const classes = todayBoxClasses(read("src/components/Header.tsx"));
  assert.ok(classes);
  assert.equal(todayBoxIsLong(classes), false);
});

test("rejects a short «Өнөөдөр» box that only hugs its content (shrink-0, no flex-1)", () => {
  assert.equal(todayBoxIsLong(todayBoxClasses('<div data-today className="relative flex shrink-0 items-center">')), false);
  assert.equal(todayBoxIsLong(todayBoxClasses("<div className=\"flex-1\">")), false);
});
