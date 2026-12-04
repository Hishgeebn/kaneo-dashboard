import "server-only";
import { z } from "zod";
import { DEFAULTS } from "./defaults";

/** Server-side settings, validated once at startup. See .env.example; non-secret defaults are in defaults.ts. */
const schema = z.object({
  KANEO_API_URL: z.url().default(DEFAULTS.KANEO_API_URL),
  KANEO_API_TOKEN: z.string().min(1, "KANEO_API_TOKEN is required"),
  KANEO_WORKSPACE_ID: z.string().min(1).default(DEFAULTS.KANEO_WORKSPACE_ID),
  /** Workspace for the «Ажлын явц» page (/tasks); empty = the page says it is not set up. */
  KANEO_TASKS_WORKSPACE_ID: z.string().trim().default(DEFAULTS.KANEO_TASKS_WORKSPACE_ID),
  KANEO_EXCLUDE_PROJECTS: z.string().default(DEFAULTS.KANEO_EXCLUDE_PROJECTS),
  KANEO_AI_USER_IDS: z.string().default(""),
  KANEO_STAFF_USER_IDS: z.string().default(""),
  KANEO_TEST_MARKERS: z.string().default(DEFAULTS.KANEO_TEST_MARKERS),
  /** Projects whose cards are the chatbot's requests (counted from CHATBOT_API_URL when it works). */
  KANEO_CHATBOT_PROJECTS: z.string().default(DEFAULTS.KANEO_CHATBOT_PROJECTS),
  /** Signs Kaneo's webhook deliveries; unset = every delivery is refused. */
  KANEO_WEBHOOK_SECRET: z.string().default(""),
  // Chatbot backend; both unset = the dashboard shows Kaneo only.
  CHATBOT_API_URL: z.union([z.literal(""), z.url()]).default(""),
  CHATBOT_DASHBOARD_TOKEN: z.string().default(""),
});

const list = (s: string) =>
  s.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);

// An empty line in .env (e.g. `KANEO_WORKSPACE_ID=` copied from .env.example) means "use the default".
const parsed = schema.parse(Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== "")));

export const env = {
  ...parsed,
  /** Kaneo user ids whose resolutions count as "Azaa AI". */
  aiUserIds: new Set(list(parsed.KANEO_AI_USER_IDS)),
  staffUserIds: new Set(list(parsed.KANEO_STAFF_USER_IDS)),
  /** Substrings (title/description) that mark test submissions. */
  testMarkers: list(parsed.KANEO_TEST_MARKERS),
  /** Projects whose name contains one of these are skipped (staging, test boards…). */
  excludeProjects: list(parsed.KANEO_EXCLUDE_PROJECTS),
  /** Projects holding the chatbot's cards. */
  chatbotProjects: list(parsed.KANEO_CHATBOT_PROJECTS),
};
