// Run with `npm test`. The /tasks TV has the design mock's filter row again (the owner asked for it back): «Төсөл»
// chips in ONE row and a «Хүн» menu that lists every person, «Бүх хүн» first, with a «×» once someone is chosen.
// The «Албад» / «Системүүд» / «Хүмүүс» rows stay filter links too. Source checks only: nothing here talks to Kaneo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

/** Each row of the list is a <Link> to the given filter. */
const rowsLinkTo = (source, filter) => new RegExp(`<Link\\s+href=\\{filterHref\\(\\{ ${filter} \\}\\)\\}`).test(source);

test("lanes, systems and people rows are filter links", () => {
  const lanes = read("src/components/tv/TvLanes.tsx");
  assert.match(lanes, /href: filterHref\(\{ project: p\.id, system \}\)/);
  assert.match(lanes, /href: filterHref\(\{ project, system: s\.key \}\)/);
  assert.match(lanes, /<Link href=\{row\.href\} className="flex h-full /); // the touch row is the link, as tall as the row
  assert.equal(rowsLinkTo(read("src/components/tv/TvPeople.tsx"), "project, assignee: p\\.key, system"), true);
  assert.match(read("src/components/tv/TvPeople.tsx"), /<Link[\s\S]*className="flex h-full /);
  assert.match(read("src/app/tasks/page.tsx"), /<TvPeople people=\{progress\.byAssignee\} project=\{projectId\} system=\{system\} \/>/);
});

test("rejects a plain row that filters nothing", () => {
  assert.equal(rowsLinkTo('<li key={p.id}><span>{p.name}</span></li>', "project: p\\.id"), false);
});

/** Chips never wrap: one flex row (no flex-wrap), inactive chips may shrink and end in «…». */
const chipsOneRow = (source) =>
  /<nav\b[^>]*className="flex min-w-0 [^"]*overflow-hidden/.test(source) && !/flex-wrap/.test(source) && /whitespace-nowrap/.test(source) && /\btruncate\b/.test(source);

test("project chips stay in one row", () => {
  const bar = read("src/components/tv/TvFilterBar.tsx");
  assert.match(bar, /\[\{ id: "", name: "Бүгд" \}, \.\.\.projects\]/); // Бүгд + every project
  assert.match(bar, /<Segmented label="Төсөл сонгох" items=\{chips\} compact \/>/);
  assert.equal(chipsOneRow(read("src/components/Segmented.tsx")), true);
  assert.match(read("src/app/tasks/page.tsx"), /<TvFilterBar\b/);
});

test("rejects chips that wrap to a second row", () => {
  assert.equal(chipsOneRow('<nav aria-label="x" className="flex min-w-0 flex-wrap overflow-hidden"><Link className="whitespace-nowrap"><span className="truncate" />'), false);
  assert.equal(chipsOneRow('<nav aria-label="x" className="flex gap-1"><Link className="whitespace-nowrap" />'), false);
});

/** The menu maps over every person it is given (no slice / cap) and the page gives it every option. */
const listsEveryone = (menu, page) => /\{people\.map\(\(p\) =>/.test(menu) && !/people\.slice\(|people\.filter\([^)]*\)\.map\(|\.slice\(0, \d+\)\.map/.test(menu) && /people=\{options\}/.test(page);

test("lists every person in the dropdown", () => {
  const menu = read("src/components/tv/PersonMenu.tsx");
  assert.equal(listsEveryone(menu, read("src/app/tasks/page.tsx")), true);
  assert.match(read("src/components/tv/TvFilterBar.tsx"), /people=\{people\.map\(\(p\) => \(\{ \.\.\.p, href: filterHref\(\{ project, assignee: p\.key, system \}\) \}\)\)\}/);
});

test("rejects a person dropdown that caps the list", () => {
  const page = read("src/app/tasks/page.tsx");
  assert.equal(listsEveryone("{people.slice(0, 8).map((p) => <Link />)}", page), false);
  assert.equal(listsEveryone("{people.map((p) => <Link />)}", "people={options.slice(0, 10)}"), false);
});

/** The menu has «Бүх хүн» (link without a person) and the bar a «×» that drops the chosen person. */
const canClear = (menu, bar) =>
  /<Link href=\{all\}[\s\S]*Бүх хүн/.test(menu) &&
  /all=\{filterHref\(\{ project, system \}\)\}/.test(bar) &&
  /\{assignee && \([\s\S]*<Link\s+href=\{filterHref\(\{ project, system \}\)\}/.test(bar);

test("person dropdown has Бүх хүн and a clear ×", () => {
  assert.equal(canClear(read("src/components/tv/PersonMenu.tsx"), read("src/components/tv/TvFilterBar.tsx")), true);
});

test("rejects a person dropdown without a Бүгд/clear option", () => {
  const bar = read("src/components/tv/TvFilterBar.tsx");
  assert.equal(canClear("{people.map((p) => <Link href={p.href}>{p.name}</Link>)}", bar), false);
  assert.equal(canClear(read("src/components/tv/PersonMenu.tsx"), '<PersonMenu all={filterHref({ project, system })} />'), false); // no ×
});

test("band names the active filter (system too) and clears a system", () => {
  const page = read("src/app/tasks/page.tsx");
  assert.match(page, /`Шүүлтүүр: \$\{chosen\.join\(" · "\)\}`/);
  assert.match(page, /`Систем: \$\{chosenSystem\.name\}`/);
  assert.match(page, /clearHref=\{system \? "\/tasks" : undefined\}/);
  assert.match(read("src/components/tv/TvTopBar.tsx"), /\{clearHref && \([\s\S]*<Link href=\{clearHref\}[\s\S]*Бүгд рүү/);
  assert.match(page, /systemOptions\(all\)\.find\(\(s\) => s\.key === first\(params\.system\)\)/); // unknown → «Бүгд»
});

test("rejects a system filter the band cannot clear", () => {
  assert.doesNotMatch(read("src/app/tasks/page.tsx"), /clearHref=\{project \|\| person \? "\/tasks" : undefined\}/);
});

test("Системүүд shares the middle card with Албад (rotating pages)", () => {
  const lanes = read("src/components/tv/TvLanes.tsx");
  assert.match(lanes, /title: "Албад"[\s\S]*title: "Системүүд"/);
  assert.match(lanes, /<Rotator heads=\{heads\} pages=\{pages\}/);
  assert.match(read("src/app/tasks/page.tsx"), /<TvLanes projects=\{progress\.byProject\} systems=\{progress\.bySystem\}/);
  assert.match(read("src/components/tv/Rotator.tsx"), /heads\?\.\[current\] \?\? \{ title, aside \}/);
});

test("list view has a Системүүд card whose rows link to ?system=…&tv=0", () => {
  const page = read("src/app/tasks/page.tsx");
  assert.match(page, /title="Системүүд"[\s\S]*href: filterHref\(\{ project: projectId, system: s\.key, tv: "0" \}\)/);
  assert.match(read("src/components/ProjectProgress.tsx"), /<Link href=\{p\.href\}/);
});

test("person filter renders TvPersonTasks", () => {
  const page = read("src/app/tasks/page.tsx");
  assert.match(page, /<TvPersonTasks person=\{one\} [^>]*parentOf=\{parentOf\}[^>]*\/>/);
  // the person's tasks replace the lanes / people / late sections
  assert.match(page, /one \? \([\s\S]*<TvPersonTasks[\s\S]*\) : \([\s\S]*<TvLanes/);
  const list = read("src/components/tv/TvPersonTasks.tsx");
  assert.match(list, /\.\.\.person\.openTasks, \.\.\.person\.doneTasks/);
});

test("the Kaneo column name shows only in the select of a person's row", () => {
  const list = read("src/components/tv/TvPersonTasks.tsx");
  assert.doesNotMatch(list, /columnName/);
  assert.match(list, /<StatusSelect taskId=\{t\.id\} value=\{t\.columnId\} columns=\{columns\} tv \/>/);
});
