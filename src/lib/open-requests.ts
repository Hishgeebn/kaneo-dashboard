// Pure maths for the home page's «Шийдвэрлээгүй хүсэлт» list. No "server-only" and no runtime `@/`
// imports, so `npm test` can load it with plain Node.
import { tz } from "@date-fns/tz";
import { differenceInCalendarDays, endOfWeek, format, isAfter, startOfWeek, subWeeks } from "date-fns";
import type { ChatbotDashboard } from "./chatbot/schema";
import type { StudentRequest } from "./kaneo/requests";

const ub = { in: tz("Asia/Ulaanbaatar") };

/**
 * One line on the TV. PRIVACY: the TV hangs in a public office, so this type has no student name
 * or code on purpose: only the request number, type, status, staff assignee and lateness.
 */
export type OpenRow = {
  key: string;
  /** Kaneo card number; null for chatbot requests. */
  number: number | null;
  type: string;
  status: string;
  /** Staff member holding a Kaneo card. */
  assignee: string | null;
  /** Office holding a chatbot request (an office, not a person). */
  office: string | null;
  overdue: boolean;
  /** MM/dd in Ulaanbaatar time. */
  due: string | null;
  dueText: string;
  dueMs: number | null;
};

/** Overdue = still open past its due date, or closed after it. */
export function isOverdue(r: StudentRequest, now: Date) {
  return r.dueAt !== null && isAfter(r.closedAt ?? now, r.dueAt);
}

/** Closed (resolved or rejected) after its due date. */
export function isClosedLate(r: StudentRequest) {
  return r.outcome !== "open" && r.dueAt !== null && r.closedAt !== null && isAfter(r.closedAt, r.dueAt);
}

/**
 * The current backlog: every open Kaneo request (whatever the period) plus the chatbot's open ones.
 * Rows are most overdue first, then nearest due date, then those without a due date.
 */
export function openBoard(all: StudentRequest[], bot: ChatbotDashboard | null, now: Date) {
  const kaneoOpen = all.filter((r) => r.outcome === "open");
  const kaneoRows = kaneoOpen.map((r): OpenRow => {
    const late = isOverdue(r, now);
    const daysLeft = r.dueAt ? differenceInCalendarDays(r.dueAt, now, ub) : null;
    return {
      key: `${r.number}-${r.createdAt.getTime()}`,
      number: r.number,
      type: r.type,
      status: r.status,
      assignee: r.assignee,
      office: null,
      overdue: late,
      due: r.dueAt ? format(r.dueAt, "MM/dd", ub) : null,
      dueText:
        daysLeft === null
          ? "Хугацаагүй"
          : late
            ? `${Math.max(1, -daysLeft)} хоног хэтэрсэн`
            : daysLeft === 0
              ? "Өнөөдөр дуусна"
              : `${daysLeft} хоног үлдсэн`,
      dueMs: r.dueAt?.getTime() ?? null,
    };
  });
  // shortcut: chatbot API lists only late requests (max 50); ask the backend for all open ids if the office wants them listed
  const botRows = (bot?.overdue.open ?? []).map(
    (o): OpenRow => ({
      key: `bot-${o.request_id}`,
      number: null,
      type: `№${o.number} ${o.title}`,
      status: "Чатбот",
      assignee: null,
      office: o.office,
      overdue: true,
      due: format(new Date(o.due), "MM/dd", ub),
      dueText: `${Math.max(1, o.days_late)} хоног хэтэрсэн`,
      dueMs: new Date(o.due).getTime(),
    }),
  );

  const rows = [...kaneoRows, ...botRows].sort(
    (a, b) =>
      (a.dueMs ?? Infinity) - (b.dueMs ?? Infinity) ||
      (a.number ?? Infinity) - (b.number ?? Infinity) ||
      a.key.localeCompare(b.key),
  );
  const total = kaneoOpen.length + (bot?.totals.open ?? 0);
  return {
    total,
    overdue: kaneoRows.filter((r) => r.overdue).length + (bot?.totals.overdue_open ?? 0),
    rows,
    /** Chatbot requests counted in `total` but not listed (not late). */
    unlisted: Math.max(0, total - rows.length),
  };
}

export type WeekOpen = { label: string; open: number; current: boolean };

/**
 * How many requests were still unresolved at the end of each Mon–Sun week (Ulaanbaatar time), oldest
 * first; the newest week ends now. Kaneo is replayed from created/closed dates; the chatbot is walked
 * back from today's open total by its daily arrived − resolved − rejected. A past week the chatbot's
 * daily history does not reach is dropped, never guessed.
 */
export function openByWeek(
  requests: StudentRequest[],
  bot: Pick<ChatbotDashboard, "totals" | "daily"> | null,
  now: Date,
  weeks = 8,
): WeekOpen[] {
  const week = { weekStartsOn: 1 as const, ...ub };
  const firstDay = bot?.daily[0]?.date;
  const out: WeekOpen[] = [];
  for (let i = 0; i < weeks; i++) {
    const start = startOfWeek(subWeeks(now, i, ub), week);
    const end = i === 0 ? now : endOfWeek(start, week);
    const endDay = format(end, "yyyy-MM-dd", ub);
    if (bot && i > 0 && (!firstDay || format(new Date(end.getTime() + 86_400_000), "yyyy-MM-dd", ub) < firstDay)) continue;
    let open = requests.filter(
      (r) => !isAfter(r.createdAt, end) && (r.outcome === "open" || (r.closedAt !== null && isAfter(r.closedAt, end))),
    ).length;
    if (bot) {
      // shortcut: chatbot daily[] has no cancellations, so past weeks undercount by later cancellations; exact once the backend adds daily cancelled
      const later = bot.daily.filter((d) => d.date > endDay).reduce((n, d) => n + d.arrived - d.resolved - d.rejected, 0);
      open += Math.max(0, bot.totals.open - later);
    }
    out.unshift({ label: i === 0 ? "Энэ 7 хоног" : format(start, "MM/dd", ub), open, current: i === 0 });
  }
  return out;
}
