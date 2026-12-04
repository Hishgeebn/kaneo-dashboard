import "server-only";
import { tz } from "@date-fns/tz";
import { format, startOfDay, subDays } from "date-fns";
import { connection } from "next/server";
import { getChatbotDashboard } from "@/lib/chatbot/client";
import type { ChatbotDashboard } from "@/lib/chatbot/schema";
import { averageDecisionTime } from "@/lib/decision-time";
import { env } from "@/lib/env";
import { getStudentRequests, type StudentRequest } from "@/lib/kaneo/requests";
import { openBoard, openByWeek } from "@/lib/open-requests";
import { chatbotRuleRejections, resolutionBreakdown } from "@/lib/resolution-breakdown";
import { requestCounts, staffRejectedTypes } from "@/lib/request-counts";
import { chatbotDayAttribution } from "@/lib/today";

/** All dates are grouped by Ulaanbaatar local time. */
const ub = { in: tz("Asia/Ulaanbaatar") };
const dayKey = (d: Date) => format(d, "yyyy-MM-dd", ub);

export const PERIODS = {
  "7d": { label: "7 хоног", days: 7 },
  "1m": { label: "1 сар", days: 30 },
  "6m": { label: "6 сар", days: 182 },
} as const;
export type PeriodKey = keyof typeof PERIODS;

/** Whose requests are shown: ?source=all|app|chatbot */
export const SOURCES = { all: "Бүгд", app: "Апп (REQ)", chatbot: "Чатбот" } as const;
export type SourceKey = keyof typeof SOURCES;

/** `chatbot` = resolutions from the chatbot API, which does not say per day who decided. */
export type DayStat = { arrived: number; staff: number; ai: number; chatbot: number };
export type Ranked = { label: string; value: number };

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;

export async function getDashboard(period: PeriodKey, source: SourceKey) {
  const { requests: kaneo, fetchedAt } = await getStudentRequests();
  // The weekly backlog chart needs ~8 weeks of chatbot days, so it asks for 6m once more (cached).
  const [status, longStatus, weekStatus] = await Promise.all([
    source === "app" ? "off" : getChatbotDashboard(period),
    source === "app" || period === "6m" ? null : getChatbotDashboard("6m"),
    source === "app" || period === "7d" ? null : getChatbotDashboard("7d"),
  ]);
  const bot = typeof status === "object" ? status : null;
  await connection(); // the rest depends on the current time, so run it per request
  const now = new Date();

  // While the chatbot API is unset or failing, the chatbot's own Kaneo cards stand in for it.
  const isChatbotCard = (r: StudentRequest) => env.chatbotProjects.some((w) => r.project.toLowerCase().includes(w));
  const shown = kaneo.filter((r) => (isChatbotCard(r) ? source !== "app" && !bot : source !== "chatbot"));

  const from = startOfDay(subDays(now, PERIODS[period].days - 1, ub), ub);
  const isInPeriod = (r: StudentRequest) => r.createdAt >= from && r.createdAt <= now;
  const requests = shown.filter(isInPeriod);
  const resolved = requests.filter((r) => r.outcome === "resolved");
  const closedRejected = requests.filter((r) => r.outcome === "rejected");
  const rejected = closedRejected.filter((r) => !isChatbotCard(r) || r.verifiedStaffClose);
  const unverifiedChatbotRejections = closedRejected.some((r) => isChatbotCard(r) && !r.verifiedStaffClose && r.closedBy !== "ai");
  const ruleRejected = chatbotRuleRejections(bot);
  const chatbotStaffRejected = bot
    ? ruleRejected === null ? null : bot.totals.rejected - ruleRejected
    : unverifiedChatbotRejections ? null : 0;

  // Long history only when the chatbot answered; otherwise its Kaneo cards are already in `shown`.
  const history = bot && (period === "6m" ? bot : typeof longStatus === "object" && longStatus ? longStatus : null);

  const days = dailyStats(shown);
  addChatbotDays(days, bot?.daily ?? []);
  const today = dayKey(now);
  const aiConfigured = env.aiUserIds.size > 0;
  const todayKaneo = resolutionBreakdown(shown.filter((r) => r.outcome === "resolved" && r.closedAt && dayKey(r.closedAt) === today), aiConfigured, null);
  const todayChatbot = chatbotDayAttribution(bot?.daily.find((day) => day.date === today),
    [weekStatus, bot].flatMap((report) => {
      if (!report || typeof report !== "object") return [];
      const split = resolutionBreakdown([], false, report);
      return [{
        resolved: report.totals.resolved, daily: report.daily,
        ai: split.aiBreakdownComplete ? split.aiResolved : null, staff: split.staffResolved,
      }];
    }),
  );
  const attribution = {
    ai: todayKaneo.aiBreakdownComplete && todayChatbot.ai !== null ? todayKaneo.aiResolved + todayChatbot.ai : null,
    staff: todayKaneo.staffResolved !== null && todayChatbot.staff !== null ? todayKaneo.staffResolved + todayChatbot.staff : null,
  };

  return {
    period,
    source,
    /** When Kaneo data was last loaded, and whether chatbot data was unavailable. */
    loaded: {
      fetchedAt: format(fetchedAt, "HH:mm", ub),
      /** Why the chatbot API was not used, when it should have been. */
      chatbotProblem: status === "error" || status === "denied" ? status : null,
    },
    today: { label: format(now, "MM/dd", ub), ...(days.get(today) ?? emptyDay()), attribution },
    kpi: {
      ...requestCounts({ open: requests.length - resolved.length - closedRejected.length, resolved: resolved.length, rejected: rejected.length }, bot?.totals, chatbotStaffRejected),
      ...resolutionBreakdown(resolved, aiConfigured, bot),
      decisionTime: averageDecisionTime(requests, bot),
    },
    rejectedTypes: rank([
      ...rejected.map((r) => ({ label: r.type, value: 1 })),
      ...staffRejectedTypes(bot, chatbotStaffRejected),
    ], 3),
    /** Current backlog across all arrival dates. */
    open: openBoard(shown, bot, now),
    /** Unresolved at each week's end, or null when the chatbot's history could not be loaded. */
    openWeeks: bot && !history ? null : openByWeek(shown, history, now),
  };
}

export type OpenBoard = Dashboard["open"];

const emptyDay = (): DayStat => ({ arrived: 0, staff: 0, ai: 0, chatbot: 0 });

/** Per day: how many requests arrived, and how many were resolved by staff / AI. */
function dailyStats(requests: StudentRequest[]) {
  const days = new Map<string, DayStat>();
  const day = (d: Date) => {
    const key = dayKey(d);
    if (!days.has(key)) days.set(key, emptyDay());
    return days.get(key)!;
  };
  for (const r of requests) {
    day(r.createdAt).arrived++;
    if (r.outcome === "resolved" && r.closedAt) day(r.closedAt)[r.closedBy === "ai" ? "ai" : "staff"]++;
  }
  return days;
}

/** Adds the chatbot API's per-day rows (already Ulaanbaatar days) to the Kaneo ones. */
function addChatbotDays(days: Map<string, DayStat>, daily: ChatbotDashboard["daily"]) {
  for (const d of daily) {
    if (d.arrived === 0 && d.resolved === 0) continue; // keep "Хүсэлтгүй" days empty
    const stat = days.get(d.date) ?? emptyDay();
    stat.arrived += d.arrived;
    stat.chatbot += d.resolved;
    days.set(d.date, stat);
  }
}

/** Top 5 labels by summed value. */
function rank(items: Ranked[], top = 5): Ranked[] {
  const totals = new Map<string, number>();
  for (const { label, value } of items) totals.set(label, (totals.get(label) ?? 0) + value);
  return [...totals]
    .map(([label, value]) => ({ label, value }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, top);
}
