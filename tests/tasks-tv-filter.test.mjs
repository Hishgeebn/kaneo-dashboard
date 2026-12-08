// Run with `npm test`. The /tasks TV has the design mock's filter row again (the owner asked for it back): «Төсөл»
// chips in ONE row and a «Хүн» menu that lists every person, «Бүх хүн» first, with a «×» once someone is chosen.
// The «Албад» / «Хүмүүс» rows and the «Системүүд» tiles stay filter links too. Source checks only: nothing here talks to Kaneo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

/** Each row of the list is a <Link> to the given filter. */
const rowsLinkTo = (source, filter) => new RegExp(`<Link\\s+href=\\{filterHref\\(\\{ ${filter} \\}\\)\\}`).test(source);

test("lanes, systems and people rows are filter links", () => {
  const lanes = read("src/components/tv/TvLanes.tsx");
  assert.match(lanes, /href: filterHref\(\{ project: p\.id, system \}\)/);
  assert.match(read("src/components/tv/TvSystems.tsx"), /href=\{filterHref\(\{ project, system: s\.key \}\)\}/);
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

/** The systems card maps over every system it gets, in the given order (bySystem: «Системгүй» last), with no pages. */
const everySystemAtOnce = (source) =>
  /\{systems\.map\(\(s\) =>/.test(source) && !/paginate\(|<Rotator|systems\.slice\(|\.sort\(|mostLateFirst\(|\.toSorted\(/.test(source);

test("Системүүд has its own card: every system at once, not paged, in bySystem order", () => {
  assert.equal(everySystemAtOnce(read("src/components/tv/TvSystems.tsx")), true);
  const page = read("src/app/tasks/page.tsx");
  assert.match(page, /<TvSystems systems=\{progress\.bySystem\} project=\{projectId\} system=\{system\} className="col-span-2" \/>/);
  assert.match(page, /<TvLanes projects=\{progress\.byProject\} system=\{system\} \/>/);
  // «Албад» and «Хүмүүс» stay on screen next to it
  assert.match(page, /<TvLanes[\s\S]*<TvPeople[\s\S]*<TvSystems/);
  assert.match(read("src/components/tv/TvLanes.tsx"), /<Rotator title="Албад" aside="хоцорсноор" pages=\{pages\}/);
});

test("rejects a systems card that pages, caps or re-sorts the systems", () => {
  assert.equal(everySystemAtOnce("{paginate(systems, 10).map((page) => <ul>{page.map((s) => <li />)}</ul>)}"), false);
  assert.equal(everySystemAtOnce("<Rotator pages={pages} />{systems.map((s) => <li />)}"), false);
  assert.equal(everySystemAtOnce("{systems.slice(0, 8).map((s) => <li />)}"), false);
  assert.equal(everySystemAtOnce("{mostLateFirst(systems).map((s) => <li />)}"), false); // would move «Системгүй» off the end
});

/** «Системүүд» rotating inside a card (the old shape: it took turns with «Албад»). */
const systemsRotate = (source) => /"Системүүд"/.test(source) && /<Rotator\b/.test(source);

test("rejects «Албад» and «Системүүд» taking turns in one rotating card again", () => {
  assert.equal(systemsRotate(read("src/components/tv/TvLanes.tsx")), false);
  assert.equal(systemsRotate(read("src/components/tv/TvSystems.tsx")), false);
  assert.equal(systemsRotate('const lists = [{ title: "Албад" }, { title: "Системүүд" }]; <Rotator heads={heads} pages={pages} />'), true);
});

test("a system opens its own task list (system mode), with the chosen person too", () => {
  const page = read("src/app/tasks/page.tsx");
  assert.match(page, /taskGroup\(chosenSystem\.key, chosenSystem\.name, tasksOfSystem\([\s\S]*?, chosenSystem\.key, assignee\)\)/);
  // the system list comes before the person list and the board
  assert.match(page, /systemTasks && chosenSystem \? \([\s\S]*<TvPersonTasks[\s\S]*system=\{\{ name: chosenSystem\.name, personName: person\?\.name, clearHref: "\/tasks" \}\}[\s\S]*\) : empty \? \([\s\S]*\) : one \? \(/);
  assert.match(page, /<AssigneeCards people=\{\[systemTasks\]\} [^>]*system \/>/); // list view ?tv=0 too
  const list = read("src/components/tv/TvPersonTasks.tsx");
  assert.match(list, /label: "Бүгд рүү"/);
  assert.match(list, /system \? "Энэ системд ажил алга" : "Энэ хүнд ажил алга"/);
});

test("rejects a system tile that only filters the board instead of listing its tasks", () => {
  const page = read("src/app/tasks/page.tsx");
  // the board (TvLanes) is only reached when no system is chosen
  assert.doesNotMatch(page, /\{empty \? \(\s*<TvMessage title="Ажил алга">\{emptyText\}<\/TvMessage>\s*\) : one \? \(/);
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

test("the Kaneo column name shows only in the status pill (select) of a task row", () => {
  for (const file of ["src/components/tv/TvPersonTasks.tsx", "src/components/TaskRow.tsx"]) assert.doesNotMatch(read(file), /columnName/, file);
  assert.match(read("src/components/TaskRow.tsx"), /<StatusSelect taskId=\{t\.id\} value=\{t\.columnId\} columns=\{columns\} tone=\{columnStage\(t\)\} tv=\{tv\} \/>/);
  assert.match(read("src/components/tv/TvPersonTasks.tsx"), /<TaskGroupRows key=\{item\.row\.task\.id\} /);
});

test("rotating cards can be switched by hand: ‹ › and one button per page", () => {
  const rotator = read("src/components/tv/Rotator.tsx");
  assert.match(rotator, /onClick=\{\(\) => go\(current - 1\)\} aria-label="Өмнөх хуудас"/);
  assert.match(rotator, /onClick=\{\(\) => go\(current \+ 1\)\} aria-label="Дараагийн хуудас"/);
  assert.match(rotator, /onClick=\{\(\) => go\(i\)\}\s+aria-label=\{`\$\{i \+ 1\}-р хуудас`\}/);
  const hook = read("src/components/tv/useRotation.ts");
  assert.match(hook, /setIndex\(\(\(i % count\) \+ count\) % count\)/); // ‹ on page 1 wraps to the last page
  assert.match(hook, /\[count, seconds, paused, jumps\]/); // a jump restarts the countdown
});

test("pager buttons do not freeze the TV rotation (only real controls like the status select hold the page)", () => {
  const rotator = read("src/components/tv/Rotator.tsx");
  assert.match(rotator, /<nav data-pager/);
  assert.match(rotator, /onFocus=\{\(e\) => !\(e\.target as HTMLElement\)\.closest\("\[data-pager\]"\) && setFocused\(true\)\}/);
  assert.doesNotMatch(rotator, /onFocus=\{\(\) => setFocused\(true\)\}/);
});

/** The person / system task list: one hand-scrollable list (AutoScroll manual), no rotating pages. */
const scrollsAsOneList = (source) => /<AutoScroll manual>\{items\}<\/AutoScroll>/.test(source) && !/<Rotator\b|paginate\(/.test(source);

test("a person's / system's tasks are one scrolling list (AutoScroll manual), not Rotator pages", () => {
  assert.equal(scrollsAsOneList(read("src/components/tv/TvPersonTasks.tsx")), true);
  assert.match(read("src/components/tv/TvPersonTasks.tsx"), /className="sticky top-0 /); // section heads stick
  const scroller = read("src/components/AutoScroll.tsx");
  assert.match(scroller, /overflow-y-auto/); // wheel, touch and scrollbar work
  assert.match(scroller, /prefers-reduced-motion: reduce\)"\)\.matches\) return stop;/); // reduced motion: by hand only
  assert.match(scroller, /onFocus=\{\(\) => \(focused\.current = true\)\}/);
  // the other cards keep their pages and ‹ ›
  assert.match(read("src/components/tv/TvLanes.tsx"), /<Rotator /);
  assert.match(read("src/components/tv/TvPeople.tsx"), /<Rotator /);
});

test("rejects a task list that still pages with the Rotator", () => {
  assert.equal(scrollsAsOneList("const pages = paginate(rows, 7); <Rotator pages={pages} />"), false);
  assert.equal(scrollsAsOneList("<AutoScroll manual>{items}</AutoScroll><Rotator pages={pages} />"), false);
});

/** A task list that folds subtasks: it renders parent groups (groupSubtasks → TaskGroupRows), never row by row. */
const foldsSubtasks = (source) => /groupSubtasks(?:<never>)?\(/.test(source) && /<TaskGroupRows\b/.test(source) && !/<TaskRow\b/.test(source);

test("subtasks sit under their parent: open at first (every task shown), folded by «done/total дэд ажил»", () => {
  for (const file of ["src/components/tv/TvPersonTasks.tsx", "src/components/AssigneeCards.tsx"]) assert.equal(foldsSubtasks(read(file)), true, file);
  const row = read("src/components/TaskRow.tsx");
  // the subtasks go inside the panel, the toggle into the parent row
  assert.match(row, /<SubtaskGroup>\s*<TaskRow row=\{row\} [^>]*toggle=\{<SubtaskToggle done=\{counts\.done\} total=\{counts\.total\}[^>]*\/>\}[^>]*\/>\s*<SubtaskPanel>\s*\{children\.map\(/);
  const fold = read("src/components/Subtasks.tsx");
  assert.match(fold, /const \[open, setOpen\] = useState\(true\)/); // main and subtasks all shown at first
  assert.doesNotMatch(fold, /useState\(false\)/); // must-fail: never starts folded
  assert.match(fold, /<button\s+type="button"\s+aria-expanded=\{ctx\.open\}\s+aria-controls=\{ctx\.id\}/); // Enter / Space, screen readers
  assert.match(fold, /\{done\}\/\{total\} дэд ажил/);
  assert.match(fold, /<li id=\{ctx\?\.id\} hidden=\{!ctx\?\.open\}>/);
  assert.match(fold, /ctx\.open && "rotate-90"/); // the chevron turns
  assert.match(fold, /tv \? "min-h-\[2\.2em\]" : "min-h-11"/); // ≥ 44 px (2.2em × 1.16 at 1080p)
  assert.match(fold, /if \(e\.detail > 0\) e\.currentTarget\.blur\(\)/); // a tap does not hold the auto-scroll
});

test("rejects a parent without listed subtasks getting a toggle, and subtasks rendered as their own rows", () => {
  assert.match(read("src/components/TaskRow.tsx"), /if \(children\.length === 0\) return <TaskRow row=\{row\} columns=\{cols\(row\.task\)\} \{\.\.\.props\} \/>;/);
  assert.equal(foldsSubtasks("{rows.map((row) => <TaskRow key={row.task.id} row={row} />)}"), false); // the old flat list
  assert.equal(foldsSubtasks("{groupSubtasks(rows).map((g) => <TaskGroupRows group={g} />)}{extra.map((r) => <TaskRow row={r} />)}"), false);
});
