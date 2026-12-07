// Run with `npm test`. Non-secret settings (API URL, workspace ids, project names) live in code
// (src/lib/defaults.ts), so a new server needs only the secrets in .env. The repo is public:
// tokens and secrets must never be written in code.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { DEFAULTS } from "../src/lib/defaults.ts";

const SECRET_KEYS = ["KANEO_API_TOKEN", "KANEO_WEBHOOK_SECRET", "CHATBOT_DASHBOARD_TOKEN"];

/** Keys of `defaults` that are secrets (must be empty). */
const secretsIn = (defaults) => SECRET_KEYS.filter((k) => k in defaults);

test("workspace ids and API URL work without .env", () => {
  assert.match(DEFAULTS.KANEO_API_URL, /^https:\/\//);
  assert.ok(DEFAULTS.KANEO_WORKSPACE_ID.length > 10);
  assert.ok(DEFAULTS.KANEO_TASKS_WORKSPACE_ID.length > 10);
  assert.match(readFileSync(new URL("../src/lib/env.ts", import.meta.url), "utf8"), /DEFAULTS\.KANEO_WORKSPACE_ID/);
});

test("rejects secrets in code: no token or webhook secret among the defaults", () => {
  assert.deepEqual(secretsIn(DEFAULTS), []);
  assert.deepEqual(secretsIn({ KANEO_API_TOKEN: "x", KANEO_WORKSPACE_ID: "y" }), ["KANEO_API_TOKEN"]);
});

const requestsTs = () => readFileSync(new URL("../src/lib/kaneo/requests.ts", import.meta.url), "utf8");
/** The home page loading every project but excluded ones (the old way) instead of the one chatbot project. */
const filtersByExclude = (source) => /\bexcludeProjects\b/.test(source);

test("KANEO_PROJECT_ID default is set and requests.ts filters on it", () => {
  assert.equal(DEFAULTS.KANEO_PROJECT_ID, "uiua2so3apkvs7cvsngwu3rw");
  assert.match(readFileSync(new URL("../src/lib/env.ts", import.meta.url), "utf8"), /DEFAULTS\.KANEO_PROJECT_ID/);
  assert.match(requestsTs(), /p\.id === env\.KANEO_PROJECT_ID/);
});

test("rejects loading by excludeProjects on the home page", () => {
  assert.equal(filtersByExclude(requestsTs()), false);
  assert.equal(filtersByExclude("(p) => !env.excludeProjects.some((w) => p.name.includes(w))"), true);
});
