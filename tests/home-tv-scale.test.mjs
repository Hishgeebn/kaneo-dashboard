// Run with `npm test`. The home page «/» is read on a TV from far away, so every size must scale with
// `.home-tv` (1em follows the screen); fixed px text classes would stay tiny on a 4K screen.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const HOME_FILES = [
  "src/app/page.tsx",
  ...["HomeTopBar", "HomeHero", "OpenRequests", "AutoScroll", "DecidedBy", "Breakdown", "RefreshButton", "LiveStatus", "UfeBand", "Segmented"].map(
    (name) => `src/components/${name}.tsx`,
  ),
];

/** Fixed-size text classes (Tailwind text-xs…text-lg, text-base, text-[NNpx]) found in the source. */
function fixedTextSizes(source) {
  return source.match(/\btext-(?:xs|sm|base|lg|\[\d+(?:\.\d+)?px\])(?![\w-])/g) ?? [];
}

test("home page main element has home-tv, and .home-tv scales with min(0.94vw, 1.5965vh)", () => {
  assert.match(read("src/app/page.tsx"), /<main className="home-tv /);
  const css = read("src/app/dashboard.css");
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
  assert.match(page, /<OpenRequests board=\{data\.open\} \/>/);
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
  assert.match(read("src/app/dashboard.css"), /@media \(orientation: landscape\)\s*\{\s*\.home-tv\s*\{\s*font-size:\s*min\(0\.94vw, 1\.5965vh\)/);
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
  const stat = read("src/components/OpenRequests.tsx").match(/function Stat[\s\S]*?\n}\n/)[0];
  assert.equal(labelBeforeNumber(stat), true);
});

test("rejects a Stat that puts the number before the label", () => {
  assert.equal(labelBeforeNumber('<span className="tabular-nums">{value}</span><Label>{label}</Label>'), false);
  assert.equal(labelBeforeNumber('<Label>{label}</Label><span className="tabular-nums">{value}</span>'), true);
});

/** Pages are rotated by PageCycle (removed); the open list scrolls with AutoScroll. */
const importsPageCycle = (source) => /PageCycle/.test(source);

test("OpenRequests uses AutoScroll", () => {
  const source = read("src/components/OpenRequests.tsx");
  assert.match(source, /<AutoScroll>/);
  assert.equal(importsPageCycle(source), false);
  assert.equal(importsPageCycle(read("src/app/page.tsx")), false);
});

test("rejects a home page that imports PageCycle", () => {
  assert.equal(importsPageCycle('import { PageCycle } from "@/components/PageCycle";'), true);
  assert.equal(importsPageCycle('import { AutoScroll } from "./AutoScroll";'), false);
});

/** The old «Бүгд / Апп (REQ) / Чатбот» switch: the home page now shows the chatbot's requests only. */
const hasSourceSwitch = (source) => /source=|\bSOURCES\b|\bSourceKey\b/.test(source);

test("home page has no source switch", () => {
  for (const file of ["src/app/page.tsx", "src/components/HomeTopBar.tsx", "src/lib/dashboard.ts"]) {
    assert.equal(hasSourceSwitch(read(file)), false, file);
  }
});

test("rejects a header that still links source=app", () => {
  assert.equal(hasSourceSwitch('<Link href={`/?period=${key}&source=app`}>'), true);
  assert.equal(hasSourceSwitch('<Link href={`/?period=${key}`}>'), false);
});

/** The tile labels in a HomeHero source, in order. */
const tileLabels = (source) => [...source.matchAll(/<Tile label="([^"]+)"/g)].map((m) => m[1]);

test("renders Ирсэн, Зөвшөөрсөн, Татгалзсан, Шийдвэрлээгүй and no Дундаж tile", () => {
  assert.deepEqual(tileLabels(read("src/components/HomeHero.tsx")), ["Ирсэн", "Зөвшөөрсөн", "Татгалзсан", "Шийдвэрлээгүй"]);
  assert.match(read("src/app/page.tsx"), /<HomeHero kpi=\{data\.kpi\} open=\{data\.open\.total\}/);
});

test("rejects the label Шийдвэрлэсэн on a tile", () => {
  const old = '<Tile label="Ирсэн">1</Tile><Tile label="Шийдвэрлэсэн">2</Tile><Tile label="Дундаж хугацаа">3</Tile>';
  assert.notDeepEqual(tileLabels(old), ["Ирсэн", "Зөвшөөрсөн", "Татгалзсан", "Шийдвэрлээгүй"]);
  assert.ok(tileLabels(old).includes("Шийдвэрлэсэн"));
  assert.ok(!tileLabels(read("src/components/HomeHero.tsx")).some((l) => l === "Шийдвэрлэсэн" || l.startsWith("Дундаж")));
  assert.ok(!tileLabels(read("src/components/HomeHero.tsx")).includes("Цуцалсан")); // merged into Татгалзсан
});

/** Font sizes (em) written as text-[Xem] in a source. */
const emSizes = (source) => [...source.matchAll(/text-\[([0-9.]+)em\]/g)].map((m) => Number(m[1]));
const HOME_TEXT = ["HomeHero", "OpenRequests", "DecidedBy", "Breakdown", "HomeTopBar"];

test("55\" TV: tile numbers are at least 4.5em and no home text is below 1.1em (≈ 19px at 1080p)", () => {
  assert.ok(emSizes(read("src/components/HomeHero.tsx")).some((s) => s >= 4.5));
  for (const name of HOME_TEXT) {
    const small = emSizes(read(`src/components/${name}.tsx`)).filter((s) => s < 1.1);
    assert.deepEqual(small, [], `${name} has text below 1.1em`);
  }
});

test("rejects the earlier small sizes (3.25em tile numbers, 0.9em / 1.16em captions)", () => {
  const before = '<p className="text-[3.25em]">52</p><p className="text-[1.16em]">одоо</p><span className="text-[0.9em]">#11</span>';
  assert.ok(!emSizes(before).some((s) => s >= 4.5));
  assert.ok(emSizes(before).some((s) => s < 1.1));
});

/** The groups a DecidedBy source draws: [title, total] per `<Group …>`. */
const decidedGroups = (source) => [...source.matchAll(/<Group title=\{?("[^"]*"|`[^`]*`)\}? total=\{([^}]+)\}/g)].map((m) => [m[1], m[2]]);

test("«Хүсэлт хэрхэн шийдэгдсэн бэ?» fills the right column with two groups, each its own total: decided in the period, waiting now", () => {
  const card = read("src/components/DecidedBy.tsx");
  assert.match(card, /<section aria-label="Хүсэлт хэрхэн шийдэгдсэн бэ\?" className="[^"]*\bflex-1\b/);
  assert.deepEqual(decidedGroups(card), [["`Сүүлийн ${period} шийдэгдсэн`", "decided.closed"], ['"Одоо хүлээгдэж буй"', "decided.open"]]);
  assert.match(read("src/lib/dashboard.ts"), /decided: bot && requestSplit\(bot, open\.total\)/); // same open total as the tile
  assert.match(read("src/app/page.tsx"), /<DecidedBy decided=\{data\.decided\} period=\{PERIODS\[data\.period\]\.within\} \/>/); // «1 сард»
  assert.match(card, /<span className="text-\[2\.3em\][^"]*">\{total\}<\/span>/); // each group's total, big
});

test("rejects one ring of the period's decided plus the open now (the TV of 2026-12-21: «110 шийдсэн + нээлттэй»)", () => {
  const ring = '<Ring parts={decided.parts} total={decided.total} /><span>шийдсэн +<br />нээлттэй</span>';
  assert.deepEqual(decidedGroups(ring), []);
  const card = read("src/components/DecidedBy.tsx");
  assert.doesNotMatch(card, /total=\{decided\.total\}|шийдсэн \+/);
});

test("rejects the weekly chart on home: no FlowChart in the page and its file is gone", () => {
  assert.doesNotMatch(read("src/app/page.tsx"), /FlowChart/);
  assert.throws(() => read("src/components/FlowChart.tsx"));
});
