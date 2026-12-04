import type { ChatbotDashboard } from "./chatbot/schema";
import type { StudentRequest } from "./kaneo/requests";

type DecisionDates = Pick<StudentRequest, "outcome" | "createdAt" | "closedAt" | "durationKnown">;

/** Elapsed time from arrival to a recorded decision for the selected arrival cohort. */
export function averageDecisionTime(
  requests: DecisionDates[],
  bot: Pick<ChatbotDashboard, "decision_time" | "totals"> | null,
) {
  const closedRequests = requests.filter((r) => r.outcome !== "open");
  const minutes = closedRequests.flatMap((r) => {
    if (!r.durationKnown || !r.closedAt) return [];
    const elapsed = r.closedAt.getTime() - r.createdAt.getTime();
    return Number.isFinite(elapsed) && elapsed >= 0 ? [elapsed / 60_000] : [];
  });
  const chatbotCount = bot?.decision_time.count ?? 0;
  const measured = minutes.length + chatbotCount;
  const closed = closedRequests.length + (bot?.totals.resolved ?? 0) + (bot?.totals.rejected ?? 0);
  if (measured === 0) return { average: null, measured, closed };

  const total = minutes.reduce((sum, value) => sum + value, 0) +
    (bot?.decision_time.avg_hours ?? 0) * 60 * chatbotCount;
  const averageMinutes = Math.round(total / measured);
  const average = `${Math.floor(averageMinutes / 60)}ц ${averageMinutes % 60}мин`;
  return { average, measured, closed };
}
