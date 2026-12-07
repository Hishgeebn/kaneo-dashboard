// Run with `npm test`. «Ажлын явц» (/tasks) is opened only by typing its URL; the home page has no link to it.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const path = (p) => new URL(`../${p}`, import.meta.url);

test("/tasks page still exists and opens by URL", () => {
  assert.ok(existsSync(path("src/app/tasks/page.tsx")));
});

test("rejects a link to /tasks on the home page header", () => {
  const header = readFileSync(path("src/components/HomeTopBar.tsx"), "utf8");
  assert.doesNotMatch(header, /href=["{`]*\/tasks/);
  assert.doesNotMatch(header, /Ажлын явц/);
});
