import type { ChatbotDashboard } from "./chatbot/schema";

type ChatbotDay = ChatbotDashboard["daily"][number];
type Attribution = { staff: number | null; ai: number | null };
type PeriodAttribution = Attribution & { resolved: number; daily: ChatbotDay[] };

function exactDayCount(dayTotal: number, periodTotal: number, periodCount: number | null) {
  if (periodCount === null) return null;
  const min = Math.max(0, periodCount - (periodTotal - dayTotal));
  const max = Math.min(dayTotal, periodCount);
  return min === max ? min : null;
}

/** Recover a daily split from a period only when the period totals force that split. */
export function chatbotDayAttribution(day: ChatbotDay | undefined, periods: PeriodAttribution[]): Attribution {
  if (!day?.resolved) return { ai: 0, staff: 0 };

  let ai = day.ai_resolved ?? null;
  let staff = day.person_resolved ?? null;
  if ((ai ?? 0) + (staff ?? 0) > day.resolved) return { ai: null, staff: null };

  for (const period of periods) {
    const row = period.daily.find((item) => item.date === day.date);
    const dailyTotal = period.daily.reduce((sum, item) => sum + item.resolved, 0);
    if (row?.resolved !== day.resolved || period.resolved !== dailyTotal) continue;

    const periodAI = exactDayCount(day.resolved, period.resolved, period.ai);
    const periodStaff = exactDayCount(day.resolved, period.resolved, period.staff);
    if ((ai !== null && periodAI !== null && ai !== periodAI) ||
        (staff !== null && periodStaff !== null && staff !== periodStaff)) continue;

    if ((ai ?? periodAI ?? 0) + (staff ?? periodStaff ?? 0) > day.resolved) continue;
    ai ??= periodAI;
    staff ??= periodStaff;
  }

  return { ai: ai ?? (staff === day.resolved ? 0 : null), staff: staff ?? (ai === day.resolved ? 0 : null) };
}

/** One type of today's decisions in the «Өнөөдөр» box. */
export type TodayRow = { label: string; value: number | null; color: string };

/** Today's resolutions with a staff or AI attribution. */
export function todaySplit({ staff, ai }: Attribution): TodayRow[] {
  return [
    { label: "Ажилтан", value: staff, color: "#0B63F6" },
    { label: "Azaa AI", value: ai, color: "#8FBAFB" },
  ];
}
