/**
 * Non-secret settings, kept in code so a new server needs only the secrets in .env
 * (KANEO_API_TOKEN, KANEO_WEBHOOK_SECRET, CHATBOT_DASHBOARD_TOKEN). A value in .env still wins.
 * The repo is public: never put a token or secret here (tests/env-defaults.test.mjs checks it).
 */
export const DEFAULTS = {
  KANEO_API_URL: "https://api.kaneo.ufe.edu.mn/api",
  /** Student-request workspace (home page «/»). */
  KANEO_WORKSPACE_ID: "wba7hUj9jj0hljUyNV3vg5JEH2qfoNEL",
  /** UFE WORKSPACE for «Ажлын явц» (/tasks). */
  KANEO_TASKS_WORKSPACE_ID: "f4niqdXopFzbZd4HUtTTZpoOabOf8Hg1",
  KANEO_EXCLUDE_PROJECTS: "staging,test",
  KANEO_TEST_MARKERS: "b24fm1195,pentest,tes test",
  /** «Chatbot prod»: the only project the home page «/» reads (the chatbot's requests). */
  KANEO_PROJECT_ID: "uiua2so3apkvs7cvsngwu3rw",
} as const;
