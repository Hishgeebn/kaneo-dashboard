// Pure maths for the home page's «Шийдвэрлээгүй хүсэлт» list. No "server-only" and no runtime `@/`
// imports, so `npm test` can load it with plain Node.
import { tz } from "@date-fns/tz";
import { differenceInCalendarDays, endOfWeek, format, isAfter, startOfWeek, subWeeks } from "date-fns";
import type { ChatbotDashboard } from "./chatbot/schema";
import type { StudentRequest } from "./kaneo/requests";

const ub = { in: tz("Asia/Ulaanbaatar") };

/**
 * One line on the TV. PRIVACY: the TV hangs in a public office, so this type has no student name
 * or code on purpose.
 */
export type OpenRow = {
  key: string;
  /** Kaneo card number; null for chatbot requests. */
  number: number | null;
  type: string;
  status: string;
  /** Staff member holding a Kaneo card. */
  assignee: string | null;
  office: string | null;
  project: string | null;
  waitingRole: string | null;
  /** MM/dd in Ulaanbaatar time. */
  due: string;
  dueText: string;
  dueMs: number;
};

/** The current backlog across all dates, with rows for open, overdue requests. */
export function openBoard(all: StudentRequest[], bot: ChatbotDashboard | null, now: Date) {
  const kaneoOpen = all.filter((r) => r.outcome === "open");
  const kaneoRows = kaneoOpen.flatMap((r): OpenRow[] => {
    const due = r.dueAt;
    if (!due || !isAfter(now, due)) return [];
    const daysLate = Math.max(1, differenceInCalendarDays(now, due, ub));
    return [{
      key: r.id,
      number: r.number,
      type: r.type,
      status: r.status,
      assignee: r.assignee,
      office: r.office,
      project: r.project,
      waitingRole: r.waitingRole,
      due: format(due, "MM/dd", ub),
      dueText: daysLate + " хоног хэтэрсэн",
      dueMs: due.getTime(),
    }];
  });
  const botRows = (bot?.overdue.open ?? []).map((r): OpenRow => {
    const due = new Date(r.due);
    return {
      key: "bot-" + r.request_id,
      number: null,
      type: "№" + r.number + " " + r.title,
      status: "Чатбот",
      assignee: null,
      office: r.office.trim() || null,
      project: null,
      waitingRole: null,
      due: format(due, "MM/dd", ub),
      dueText: Math.max(1, r.days_late) + " хоног хэтэрсэн",
      dueMs: due.getTime(),
    };
  });
  const rows = [...kaneoRows, ...botRows].sort(
    (a, b) => a.dueMs - b.dueMs || a.key.localeCompare(b.key),
  );
  const overdue = kaneoRows.length + (bot?.totals.overdue_open ?? 0);
  return {
    total: kaneoOpen.length + (bot?.totals.open ?? 0),
    overdue,
    rows,
    unlisted: Math.max(0, overdue - rows.length),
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
