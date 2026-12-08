/**
 * Every timer in the dashboard, in one place. Change a number here and restart the server.
 * (No "server-only": the browser-side LiveStatus reads these too.)
 */

/** Open dashboards reload the data at least this often, webhook or not. */
export const POLL_SECONDS = 5 * 60;

/** Kaneo data is reused this long before it is loaded again in the background. */
export const KANEO_REVALIDATE_SECONDS = 60;

/** Chatbot API data is reused this long before it is loaded again in the background. */
export const CHATBOT_REVALIDATE_SECONDS = 30;

/** After a webhook, wait this long for more changes so a burst causes one reload. */
export const WEBHOOK_DEBOUNCE_MS = 2_000;

/** Keep-alive ping on the live event stream, so proxies don't close it while idle. */
export const SSE_HEARTBEAT_MS = 25_000;

/** How long the browser waits before reconnecting a dropped event stream. */
export const SSE_RETRY_MS = 5_000;

/** The TV view of /tasks shows this many seconds of one page of people / projects, then the next. */
export const ROTATE_SECONDS = 15;

/** The home page's unresolved list scrolls down by one row this often (seconds per row). */
export const SCROLL_SECONDS_PER_ROW = 3;

/** A hand-scrollable list (a person's / system's tasks on /tasks) waits this long after someone scrolls it, then moves again. */
export const SCROLL_IDLE_MS = 6_000;

/** …and rests this long at the bottom before going back to the top, and at the top before sliding down again. */
export const SCROLL_END_PAUSE_MS = 4_000;

/** Subtask links (one Kaneo call per task) are reused this long; «Шинэчлэх» and webhooks do not reload them. */
export const RELATIONS_REVALIDATE_SECONDS = 300;
