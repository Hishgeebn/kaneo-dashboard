import type { ChatbotDashboard } from "./chatbot/schema";
import type { StudentRequest } from "./kaneo/requests";

type KaneoResolution = Pick<StudentRequest, "closedBy" | "verifiedStaffClose">;
type ChatbotResolutions = Pick<ChatbotDashboard, "decided_by" | "totals" | "rejection_reasons">;

/** Count rejected chatbot requests that failed an automatic rule. */
export function chatbotRuleRejections(bot: ChatbotResolutions | null): number | null {
  if (!bot) return null;

  // The service uses the staff code once for each staff rejection. Other reasons can overlap.
  const { resolved, rejected } = bot.totals;
  const { auto, person } = bot.decided_by;
  const staffReasons = bot.rejection_reasons.filter((reason) => reason.code === "staff");
  if (
    (rejected > 0 && staffReasons.length !== 1) ||
    bot.rejection_reasons.some((reason) => reason.code === "unknown" && reason.count > 0) ||
    auto + person !== resolved + rejected
  ) return null;

  const staffRejected = staffReasons[0]?.count ?? 0;
  const ruleRejected = rejected - staffRejected;
  if (ruleRejected < 0 || ruleRejected > auto || staffRejected > person) return null;
  return ruleRejected;
}

function chatbotResolutionCounts(bot: ChatbotResolutions | null) {
  if (!bot) return {};
  const { ai_resolved: ai, person_resolved: staff } = bot.decided_by;
  if ((ai ?? 0) + (staff ?? 0) > bot.totals.resolved) return {};
  if (ai !== undefined && staff !== undefined) return { ai, staff };

  const ruleRejected = chatbotRuleRejections(bot);
  if (ruleRejected === null) return { ai, staff };

  const inferredAI = bot.decided_by.auto - ruleRejected;
  const inferredStaff = bot.decided_by.person - (bot.totals.rejected - ruleRejected);
  if ((ai !== undefined && ai !== inferredAI) || (staff !== undefined && staff !== inferredStaff)) return { ai, staff };
  return { ai: inferredAI, staff: inferredStaff };
}

/** The AI numerator and staff count have independent attribution requirements. */
export function resolutionBreakdown(
  kaneo: KaneoResolution[],
  kaneoAiConfigured: boolean,
  bot: ChatbotResolutions | null,
) {
  const kaneoAI = kaneo.filter((request) => request.closedBy === "ai").length;
  const kaneoStaff = kaneo.filter((request) => request.verifiedStaffClose).length;
  const botResolved = bot?.totals.resolved ?? 0;
  const { ai: botAI, staff: botStaff } = chatbotResolutionCounts(bot);

  const aiBreakdownComplete =
    (kaneoAI + kaneoStaff === kaneo.length || (kaneoAiConfigured && kaneo.every((request) => request.closedBy !== null))) &&
    (botResolved === 0 || botAI !== undefined || botStaff === botResolved);
  const staffBreakdownComplete =
    kaneoAI + kaneoStaff === kaneo.length && (botResolved === 0 || botStaff !== undefined || botAI === botResolved);

  return {
    aiResolved: kaneoAI + (botAI ?? 0),
    aiBreakdownComplete,
    staffResolved: staffBreakdownComplete ? kaneoStaff + (botStaff ?? 0) : null,
  };
}
