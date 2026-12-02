/** One type of today's decisions in the «Өнөөдөр» box. */
export type TodayRow = { label: string; value: number; color: string };

/**
 * Today's requests by who decided them: Ажилтан, Azaa AI, Чатбот (only when the chatbot API answered,
 * `chatbot` null hides it) and Шийдвэрлээгүй. Pure, so `npm test` can check it.
 */
export function todaySplit({ arrived, staff, ai, chatbot }: { arrived: number; staff: number; ai: number; chatbot: number | null }): TodayRow[] {
  return [
    { label: "Ажилтан", value: staff, color: "#0B63F6" },
    { label: "Azaa AI", value: ai, color: "#8FBAFB" },
    ...(chatbot === null ? [] : [{ label: "Чатбот", value: chatbot, color: "#2BB3A3" }]),
    // Requests decided today may have arrived earlier, so this can't go below 0.
    { label: "Шийдвэрлээгүй", value: Math.max(arrived - staff - ai - (chatbot ?? 0), 0), color: "#DCE3EC" },
  ];
}
