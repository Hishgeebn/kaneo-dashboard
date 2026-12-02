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
