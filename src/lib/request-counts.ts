import type { ChatbotDashboard } from "./chatbot/schema";

/** Current outcomes of requests that arrived in the selected period. */
export function requestCounts(
  kaneo: { open: number; resolved: number; rejected: number },
  chatbot?: ChatbotDashboard["totals"],
  chatbotStaffRejected: number | null = 0,
) {
  const cancelled = chatbot?.cancelled ?? 0;
  const resolved = kaneo.resolved + (chatbot?.resolved ?? 0);
  const rejected = chatbotStaffRejected === null ? null : kaneo.rejected + chatbotStaffRejected;
  // Use the chatbot's own outcomes to find its open requests in the selected period.
  const chatbotOpen = (chatbot?.arrived ?? 0) - (chatbot?.resolved ?? 0) - (chatbot?.rejected ?? 0) - cancelled;
  const open = kaneo.open + chatbotOpen;
  const total = rejected === null ? null : resolved + rejected + open;
  return { total, resolved, rejected, cancelled, open };
}

/** Type counts that can be attributed to staff rejections in the chatbot report. */
export function staffRejectedTypes(
  bot: Pick<ChatbotDashboard, "totals" | "by_type"> | null,
  staffRejected: number | null,
) {
  if (!bot || !staffRejected) return [];
  const allByStaff = staffRejected === bot.totals.rejected;
  const rows = bot.by_type.flatMap((type) => {
    const value = allByStaff ? type.rejected : type.staff_rejected;
    if (value === undefined || value === 0 || value > type.rejected) return [];
    return [{ label: "№" + type.number + " " + type.title, value }];
  });
  return rows.reduce((total, row) => total + row.value, 0) <= staffRejected ? rows : [];
}
