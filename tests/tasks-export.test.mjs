// Run with `npm test`. «Excel татах» on /tasks: createdAt → month choice, the month filter (Ulaanbaatar time), the
// sheet's rows and the dependency-free .xlsx writer (parsed back as a zip). No Kaneo calls.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { crc32, inflateRawSync } from "node:zlib";
import { EXPORT_HEADERS, exportRows, filterTasks, isMonth, monthOptions, toTaskItems } from "../src/lib/tasks-progress.ts";
import { xlsx, XLSX_TYPE } from "../src/lib/xlsx.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const NOW = new Date("2026-12-08T04:00:00Z");
const columns = [
  { id: "to-do", name: "Хийх", isFinal: false },
  { id: "done", name: "Дууссан", isFinal: true },
];
const task = (id, createdAt, extra = {}) => ({ id, title: `Ажил ${id}`, number: Number(id.replace(/\D/g, "")) || null, status: "to-do", userId: null, dueDate: null, createdAt, ...extra });
const items = (tasks) => toTaskItems([{ id: "p", name: "ИТСБ", columns, tasks }], [], NOW);

test("toTaskItems keeps createdAt as a Date", () => {
  const [t] = items([task("t1", "2026-12-01T03:00:00.000Z")]);
  assert.ok(t.createdAt instanceof Date);
  assert.equal(t.createdAt.toISOString(), "2026-12-01T03:00:00.000Z");
});

test("rejects an invalid createdAt: null, the task is still listed", () => {
  const list = items([task("t1", "not a date"), task("t2", undefined)]);
  assert.equal(list.length, 2);
  assert.deepEqual(list.map((t) => t.createdAt), [null, null]);
});

test("monthOptions: each month once, newest first, in words", () => {
  const list = items([task("t1", "2026-11-05T00:00:00Z"), task("t2", "2026-12-02T00:00:00Z"), task("t3", "2026-12-09T00:00:00Z"), task("t4", "2025-01-01T00:00:00Z")]);
  assert.deepEqual(monthOptions(list), [
    { key: "2026-12", name: "2026 оны 12 сар" },
    { key: "2026-11", name: "2026 оны 11 сар" },
    { key: "2025-01", name: "2025 оны 1 сар" },
  ]);
});

test("monthOptions skips tasks without createdAt; none → []", () => {
  assert.deepEqual(monthOptions(items([task("t1", null), task("t2", "2026-12-02T00:00:00Z")])).map((m) => m.key), ["2026-12"]);
  assert.deepEqual(monthOptions(items([task("t1", null)])), []);
});

test("filterTasks by month uses Ulaanbaatar time: 2026-12-01 00:30 +08 is December", () => {
  const list = items([task("t1", "2026-12-01T00:30:00+08:00"), task("t2", "2026-11-30T23:00:00+08:00"), task("t3", null)]);
  assert.deepEqual(filterTasks(list, { month: "2026-12" }).map((t) => t.id), ["t1"]);
  assert.deepEqual(filterTasks(list, { month: "" }).map((t) => t.id), ["t1", "t2", "t3"]); // empty month keeps all
});

test("rejects a task created 2026-11-30 23:00 +08 (or with no date) from December", () => {
  const list = items([task("t2", "2026-11-30T23:00:00+08:00"), task("t3", null)]);
  assert.deepEqual(filterTasks(list, { month: "2026-12" }), []);
});

test("isMonth accepts YYYY-MM", () => {
  assert.equal(isMonth("2026-12"), true);
  assert.equal(isMonth("2026-01"), true);
});

test("isMonth rejects 2026-13, 12/2026 and empty", () => {
  for (const v of ["2026-13", "2026-00", "12/2026", "", "2026-1", "2026-12x"]) assert.equal(isMonth(v), false, v);
});

test("exportRows: header first, a subtask names its parent, Он/Сар are numbers", () => {
  const list = items([
    task("t2", "2026-12-01T20:00:00Z", { labels: ["Moodle", "Infosys"], userId: "u1", assigneeName: "Бат", dueDate: "2026-12-05T10:00:00Z" }),
    task("t1", "2026-11-30T17:00:00Z", { status: "done" }),
  ]);
  const rows = exportRows(list, list, { t2: "t1" });
  assert.deepEqual(rows[0], EXPORT_HEADERS);
  assert.equal(rows.length, 3);
  // sorted by number: t1 then t2; times in UB (+8): 2026-11-30T17Z = 12-01, 2026-12-01T20Z = 12-02
  assert.deepEqual(rows[1], ["ИТСБ", 1, "Ажил t1", "", "Хариуцагчгүй", "", "Дууссан", "Тийм", "2026-12-01", 2026, 12, "", 0]);
  assert.deepEqual(rows[2], ["ИТСБ", 2, "Ажил t2", "Ажил t1", "Бат", "Moodle, Infosys", "Хийх", "Үгүй", "2026-12-02", 2026, 12, "2026-12-05", 3]);
});

test("rejects undefined/NaN in a row with no parent, no number and no dates", () => {
  const list = items([task("x", null, { number: null, dueDate: "bad" })]);
  const [, row] = exportRows(list, list, { x: "missing-parent" });
  assert.equal(row.length, EXPORT_HEADERS.length);
  assert.deepEqual([row[1], row[3], row[8], row[9], row[10], row[11]], ["", "", "", "", "", ""]);
  for (const cell of row) assert.doesNotMatch(String(cell), /undefined|NaN/);
});

/** The zip's entries, checked: local header signature, inflated data, CRC, and the end-of-central-directory record. */
function unzip(buf) {
  const files = {};
  let at = 0;
  while (buf.readUInt32LE(at) === 0x04034b50) {
    const [crc, size, raw, nameLen, extraLen] = [buf.readUInt32LE(at + 14), buf.readUInt32LE(at + 18), buf.readUInt32LE(at + 22), buf.readUInt16LE(at + 26), buf.readUInt16LE(at + 28)];
    const name = buf.subarray(at + 30, at + 30 + nameLen).toString("utf8");
    const start = at + 30 + nameLen + extraLen;
    const data = inflateRawSync(buf.subarray(start, start + size));
    assert.equal(data.length, raw, name);
    assert.equal(crc32(data), crc, name);
    files[name] = data.toString("utf8");
    at = start + size;
  }
  const eocd = buf.length - 22;
  assert.equal(buf.readUInt32LE(eocd), 0x06054b50);
  assert.equal(buf.readUInt16LE(eocd + 10), Object.keys(files).length);
  assert.equal(buf.readUInt32LE(eocd + 16), at); // central directory starts right after the last file
  return files;
}

test("xlsx is a valid zip of 5 parts and holds Cyrillic text and numbers", () => {
  const files = unzip(xlsx([["Төсөл", "Он"], ["Киоск", 2026]]));
  assert.deepEqual(Object.keys(files), ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/worksheets/sheet1.xml"]);
  assert.match(files["xl/worksheets/sheet1.xml"], /<t xml:space="preserve">Киоск<\/t>/);
  assert.match(files["xl/worksheets/sheet1.xml"], /<c><v>2026<\/v><\/c>/);
  assert.match(files["xl/workbook.xml"], /<sheet name="Ажлын явц" /);
  assert.equal(XLSX_TYPE, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
});

test("rejects raw markup in a cell: <b>& is escaped, control characters dropped", () => {
  const sheet = unzip(xlsx([["<b>& \"x\"\u0001"]]))["xl/worksheets/sheet1.xml"];
  assert.doesNotMatch(sheet, /<b>&/);
  assert.match(sheet, /&lt;b&gt;&amp; "x"<\/t>/);
});

/** A GET form to /tasks/export with a «Сар» select whose first option is «Бүх хугацаа». */
const exportsByGet = (source) =>
  /<form method="get" action="\/tasks\/export"/.test(source) &&
  /<select\s+name="month"/.test(source) &&
  /<option value="">Бүх хугацаа<\/option>/.test(source) &&
  />Сар</.test(source) &&
  /Excel татах/.test(source) &&
  !/method="post"|"use client"|action=\{/.test(source);

test("ExportForm: plain GET to /tasks/export with a month select, on both views", () => {
  assert.equal(exportsByGet(read("src/components/ExportForm.tsx")), true);
  const page = read("src/app/tasks/page.tsx");
  assert.match(page, /const months = monthOptions\(all\);/);
  assert.match(page, /<TvTopBar[\s\S]*?>\s*<ExportForm tv months=\{months\} project=\{projectId\} assignee=\{assignee\} system=\{system\} \/>\s*<\/TvTopBar>/);
  assert.match(page, /<TaskFilters[\s\S]*?\/>\s*<ExportForm months=\{months\} project=\{projectId\} assignee=\{assignee\} system=\{system\} \/>/);
  assert.match(read("src/components/tv/TvTopBar.tsx"), /\{children\}\s*<Link href=\{listHref\}/);
});

test("rejects an export form that posts or goes elsewhere", () => {
  const ok = read("src/components/ExportForm.tsx");
  assert.equal(exportsByGet(ok.replace('method="get"', 'method="post"')), false);
  assert.equal(exportsByGet(ok.replace('action="/tasks/export"', 'action="/tasks"')), false);
  assert.equal(exportsByGet(ok.replace("Бүх хугацаа", "Бүгд")), false);
});

test("export route: 503 when not set up, 400 on a bad month, attachment named by month", () => {
  const route = read("src/app/tasks/export/route.ts");
  assert.match(route, /if \(!env\.KANEO_TASKS_WORKSPACE_ID\) return text\("Ажлын явц тохируулаагүй байна", 503\)/);
  assert.match(route, /if \(month && !isMonth\(month\)\) return text\("Сар буруу байна \(YYYY-MM\)", 400\)/);
  assert.match(route, /filename="ajliin-yavts-\$\{month \|\| "buh"\}\.xlsx"/);
  assert.doesNotMatch(route, /setTaskStatus|export async function (POST|PUT|PATCH|DELETE)/); // read-only
});
