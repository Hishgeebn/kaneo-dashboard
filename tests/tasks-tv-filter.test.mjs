// Run with `npm test`. The /tasks TV has no filter bar: the «Албад» and «Хүмүүс» rows ARE the filter (plain links,
// the URL is the state), and the band names the active filter with one clear «× Бүгд рүү» back to /tasks.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const path = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => readFileSync(path(p), "utf8");

/** Each row of the list is a <Link> to the given filter. */
const rowsLinkTo = (source, filter) => new RegExp(`<li\\b[^>]*>\\s*<Link\\s+href=\\{filterHref\\(\\{ ${filter} \\}\\)\\}`).test(source);
/** A TV filter bar: the old chip row / person dropdown. */
const hasFilterBar = (source) => /<TvFilterBar\b|<PersonMenu\b|TvFilterBar"|PersonMenu"/.test(source);

test("lanes and people rows are filter links", () => {
  assert.equal(rowsLinkTo(read("src/components/tv/TvLanes.tsx"), "project: p\\.id"), true);
  assert.equal(rowsLinkTo(read("src/components/tv/TvPeople.tsx"), "project, assignee: p\\.key"), true);
  // the touch row is the link, as tall as the row (≥ 44 px)
  for (const file of ["src/components/tv/TvLanes.tsx", "src/components/tv/TvPeople.tsx"]) assert.match(read(file), /<Link[\s\S]*className="flex h-full /, file);
  assert.match(read("src/app/tasks/page.tsx"), /<TvPeople people=\{progress\.byAssignee\} project=\{projectId\} \/>/);
});

test("rejects a TV filter bar", () => {
  assert.equal(hasFilterBar(read("src/app/tasks/page.tsx")), false);
  assert.ok(!existsSync(path("src/components/tv/TvFilterBar.tsx")) && !existsSync(path("src/components/tv/PersonMenu.tsx")));
  assert.equal(hasFilterBar('<TvFilterBar projects={projects} people={people} project="" assignee="" />'), true);
  assert.equal(rowsLinkTo('<li key={p.id}><span>{p.name}</span></li>', "project: p\\.id"), false); // a plain row filters nothing
});

/** The page gives the band a clear link back to /tasks whenever a project or a person is chosen. */
const bandClears = (page, bar) =>
  /clearHref=\{project \|\| person \? "\/tasks" : undefined\}/.test(page) && /\{clearHref && \([\s\S]*<Link href=\{clearHref\}[\s\S]*Бүгд рүү/.test(bar);

test("band shows the active filter with a clear link", () => {
  const page = read("src/app/tasks/page.tsx");
  assert.equal(bandClears(page, read("src/components/tv/TvTopBar.tsx")), true);
  assert.match(page, /`Шүүлтүүр: \$\{project\.name\}`/);
  assert.match(page, /title=\{person \? `Ажлын явц · \$\{person\.name\}` : undefined\}/);
});

test("rejects person mode without a clear link", () => {
  const bar = read("src/components/tv/TvTopBar.tsx");
  assert.equal(bandClears('clearHref={project ? "/tasks" : undefined}', bar), false); // person only: no way back
  assert.equal(bandClears('clearHref={project || person ? "/tasks" : undefined}', '<Link href="/tasks?tv=0">Жагсаалтаар харах</Link>'), false);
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
