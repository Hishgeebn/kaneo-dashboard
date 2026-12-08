// Pure maths for the home page's charts. No "server-only" and no runtime `@/` imports, so `npm test`
// can load it with plain Node.
import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import type { ChatbotDashboard } from "./chatbot/schema";
import type { StudentRequest } from "./kaneo/requests";

const ub = { in: tz("Asia/Ulaanbaatar") };
const DAY_MS = 86_400_000;

export type FlowBucket = { label: string; arrived: number; decided: number };

/**
 * The chatbot's `daily[]` (Ulaanbaatar days, zero-filled by the backend) as chart bars: one per Mon–Sun week for
 * 1m / 6m (label = the week's Monday; the first week may be partial), one per day for 7d (a week would be a single
 * bar). decided = resolved + rejected.
 */
export const weeklyFlow = (period: "7d" | "1m" | "6m") => period !== "7d";

export function flowSeries(daily: ChatbotDashboard["daily"], period: "7d" | "1m" | "6m"): FlowBucket[] {
  const out: FlowBucket[] = [];
  for (const d of daily) {
    const t = Date.parse(`${d.date}T00:00:00Z`); // a calendar day, so plain UTC arithmetic is exact
    const start = weeklyFlow(period) ? t - ((new Date(t).getUTCDay() + 6) % 7) * DAY_MS : t;
    const label = new Date(start).toISOString().slice(5, 10).replace("-", "/");
    if (out.at(-1)?.label !== label) out.push({ label, arrived: 0, decided: 0 });
    const bucket = out.at(-1)!;
    bucket.arrived += d.arrived;
    bucket.decided += d.resolved + d.rejected;
  }
  return out;
}

/** Who made the period's final decisions, in whole percent that add up to 100; null when nothing was decided. */
export function decidedShare({ auto, person }: { auto: number; person: number }) {
  const total = auto + person;
  if (total === 0) return null;
  const aiPct = Math.round((auto / total) * 100);
  return { aiPct, personPct: 100 - aiPct, total };
}

/** Today's (Ulaanbaatar) arrivals and decisions from Kaneo cards; used when the chatbot API is off. */
export function todayOf(cards: StudentRequest[], now: Date) {
  const day = (d: Date | null) => d !== null && format(d, "yyyy-MM-dd", ub) === format(now, "yyyy-MM-dd", ub);
  return {
    arrived: cards.filter((r) => day(r.createdAt)).length,
    resolved: cards.filter((r) => r.outcome === "resolved" && day(r.closedAt)).length,
    rejected: cards.filter((r) => r.outcome === "rejected" && day(r.closedAt)).length,
  };
}

/** Rejection reason codes a person chose (the rest are chatbot rules refusing at once, with no Kaneo card). */
export const STAFF_REJECTION_CODES = ["staff", "parent", "consent_lapsed"];

/**
 * The home tiles, all from the chatbot API: requests that reached the office in the period. Rule refusals (Azaa turned
 * them down at once, no Kaneo card) are left out and counted on their own (`ruleRejected`). approved + rejected = the
 * decisions in «Хэн шийдсэн бэ?» (ai + person); arrived = approved + rejected + cancelled + open for 1m/6m.
 */
export function homeTiles(bot: ChatbotDashboard) {
  const { arrived, resolved, rejected, cancelled } = bot.totals;
  const staffRejected = bot.rejection_reasons
    .filter((r) => STAFF_REJECTION_CODES.includes(r.code))
    .reduce((n, r) => n + r.count, 0);
  const ruleRejected = rejected - staffRejected;
  const { auto, person } = bot.decided_by;
  // Rule refusals never reach the office (no Kaneo card), so they are left out of every tile and of the AI/staff split.
  if (ruleRejected < 0 || ruleRejected > auto) {
    return { arrived, approved: resolved, rejected, staffRejected, ruleRejected, cancelled, ai: auto, person };
  }
  return { arrived: arrived - ruleRejected, approved: resolved, rejected: staffRejected, staffRejected, ruleRejected, cancelled, ai: auto - ruleRejected, person };
}

/** Text naming the first chatbot count that does not add up with the others; null when they all agree. */
export function sumCheck(bot: ChatbotDashboard): string | null {
  const { arrived, resolved, rejected, overdue_open } = bot.totals;
  const decided = resolved + rejected;
  const sum = <T>(rows: T[], f: (r: T) => number) => rows.reduce((n, r) => n + f(r), 0);
  const checks: [boolean, string][] = [
    [sum(bot.daily, (d) => d.arrived) === arrived, `өдөр бүрийн ирсэн ${sum(bot.daily, (d) => d.arrived)} ≠ ирсэн ${arrived}`],
    [sum(bot.daily, (d) => d.resolved + d.rejected) === decided, `өдөр бүрийн шийдсэн ${sum(bot.daily, (d) => d.resolved + d.rejected)} ≠ ${decided}`],
    [bot.decided_by.auto + bot.decided_by.person === decided, `Azaa AI + ажилтан ${bot.decided_by.auto + bot.decided_by.person} ≠ зөвшөөрсөн + татгалзсан ${decided}`],
    [bot.decision_time.count === decided, `шийдсэн хугацааны тоо ${bot.decision_time.count} ≠ ${decided}`],
    [sum(bot.by_type, (t) => t.arrived) === arrived, `төрлөөр ирсэн ${sum(bot.by_type, (t) => t.arrived)} ≠ ирсэн ${arrived}`],
    [bot.overdue.open.length <= overdue_open, `хоцорсон жагсаалт ${bot.overdue.open.length} > хоцорсон ${overdue_open}`],
    [homeTiles(bot).ruleRejected >= 0, `ажилтны татгалзал ${homeTiles(bot).staffRejected} > татгалзсан ${rejected}`],
  ];
  const bad = checks.find(([ok]) => !ok);
  return bad ? `Чатботын тоо зөрж байна: ${bad[1]}` : null;
}

/** The bucket with the most arrivals (the later one on a tie), for the chart's dark label; -1 when nothing arrived. */
export function peakIndex(flow: readonly FlowBucket[]): number {
  let peak = -1;
  flow.forEach((b, i) => {
    if (b.arrived > 0 && b.arrived >= (flow[peak]?.arrived ?? 0)) peak = i;
  });
  return peak;
}

/**
 * The four home tiles as people read them: Ирсэн = Зөвшөөрсөн + Татгалзсан + Шийдвэрлээгүй. «Татгалзсан» joins the
 * staff refusals and the cancellations (both ended without approval); rule refusals stay out, as in homeTiles.
 * `open` is the backlog shown in the open list. Without the chatbot API `cancelled` is null and counts as 0.
 */
export function heroTiles(kpi: { arrived: number; approved: number; rejected: number; cancelled: number | null }, open: number) {
  return { arrived: kpi.arrived, approved: kpi.approved, rejected: kpi.rejected + (kpi.cancelled ?? 0), open };
}
