// Pure maths for the home page's charts. No "server-only" and no runtime `@/` imports, so `npm test`
// can load it with plain Node.
import { tz } from "@date-fns/tz";
import { format } from "date-fns";
import type { ChatbotDashboard } from "./chatbot/schema";
import type { StudentRequest } from "./kaneo/requests";

const ub = { in: tz("Asia/Ulaanbaatar") };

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

/**
 * The four home tiles as people read them: Ирсэн = Зөвшөөрсөн + Татгалзсан + Шийдвэрлээгүй. «Татгалзсан» joins the
 * staff refusals and the cancellations (both ended without approval); rule refusals stay out, as in homeTiles.
 * `open` is the backlog shown in the open list. Without the chatbot API `cancelled` is null and counts as 0.
 */
export function heroTiles(kpi: { arrived: number; approved: number; rejected: number; cancelled: number | null }, open: number) {
  return { arrived: kpi.arrived, approved: kpi.approved, rejected: kpi.rejected + (kpi.cancelled ?? 0), open };
}

export type SplitPart = { key: "ai" | "person" | "lapsed" | "cancelled" | "open"; label: string; count: number };

/**
 * Every request that reached the office, by how it ended: Azaa AI decided, a person decided (staff, a Kaneo card move,
 * a parent), the parent's consent never came (the system closed it: no one decided), the student cancelled, or still
 * open (`open`, the open list's total). It adds up to «Ирсэн» (Зөвшөөрсөн + Татгалзсан + Шийдвэрлээгүй). Rule refusals
 * stay out, as in homeTiles. `decided_by.auto` holds the lapsed ones too (no person), so they move out of Azaa AI.
 */
export function requestSplit(bot: ChatbotDashboard, open: number): { parts: SplitPart[]; total: number; ruleRejected: number } {
  const t = homeTiles(bot);
  const lapsedCount = bot.rejection_reasons.find((r) => r.code === "consent_lapsed")?.count ?? 0;
  const lapsed = lapsedCount <= t.ai ? lapsedCount : 0; // shortcut: if the counts disagree, leave them in Azaa AI (sumCheck shows it)
  const parts: SplitPart[] = [
    { key: "ai", label: "Azaa AI шийдсэн", count: t.ai - lapsed },
    { key: "person", label: "Ажилтан шийдсэн", count: t.person },
    { key: "lapsed", label: "Зөвшөөрөл ирээгүй", count: lapsed },
    { key: "cancelled", label: "Оюутан цуцалсан", count: t.cancelled },
    { key: "open", label: "Шийдвэрлээгүй", count: open },
  ];
  return { parts, total: parts.reduce((n, p) => n + p.count, 0), ruleRejected: t.ruleRejected };
}
