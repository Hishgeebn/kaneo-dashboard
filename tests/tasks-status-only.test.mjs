// Run with `npm test`. Status change lives only on «Ажлын явц» (/tasks, UFE WORKSPACE), never on the
// home page's chatbot board. Source checks only: nothing here talks to Kaneo.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("tasks page uses StatusSelect", () => {
  assert.match(read("src/components/TaskRow.tsx"), /<StatusSelect\b/); // the one task row of /tasks…
  assert.match(read("src/components/tv/TvPersonTasks.tsx"), /<TaskGroupRows\b/); // …on the TV
  assert.match(read("src/components/AssigneeCards.tsx"), /<TaskGroupRows\b/); // …and in the list view
  assert.match(read("src/components/StatusSelect.tsx"), /from "@\/app\/tasks\/actions"/);
});

test("rejects changeTaskStatus imported by the home page / OpenRequests / src/app/actions.ts", () => {
  for (const file of ["src/app/page.tsx", "src/components/OpenRequests.tsx", "src/app/actions.ts"]) {
    const src = read(file);
    assert.doesNotMatch(src, /changeTaskStatus|StatusSelect|tasks\/actions|setTaskStatus/, file);
  }
});

test("rejects actions.ts calling setTaskStatus before canMoveTask", () => {
  const src = read("src/app/tasks/actions.ts");
  const check = src.indexOf("canMoveTask(");
  const write = src.indexOf("setTaskStatus(");
  assert.ok(check > 0 && write > 0, "both calls are there");
  assert.ok(check < write, "the task and column are checked before anything is sent to Kaneo");
  assert.match(src, /^"use server";/);
});

test("rejects actions.ts referencing KANEO_PROJECT_ID or /task/move", () => {
  const src = read("src/app/tasks/actions.ts");
  assert.doesNotMatch(src, /KANEO_PROJECT_ID/);
  assert.doesNotMatch(src, /\/task\/move/);
  assert.doesNotMatch(src, /kaneo\/requests/);
  assert.doesNotMatch(read("src/lib/kaneo/client.ts"), /\/task\/move/);
});
