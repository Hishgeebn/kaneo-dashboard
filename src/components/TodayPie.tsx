"use client";

import { useState } from "react";
import { Cell, Pie, PieChart } from "recharts";

/** Chatbot resolutions (its API does not say per request who decided). */
const CHATBOT_COLOR = "#2BB3A3";

/** `chatbot`: resolved chatbot requests (its API does not split them by who decided); null hides the slice. */
type Props = { arrived: number; staff: number; ai: number; chatbot: number | null };

export function TodayPie({ arrived, staff, ai, chatbot }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const slices = [
    { label: "Ажилтан", value: staff, color: "#0B63F6" },
    { label: "Azaa AI", value: ai, color: "#8FBAFB" },
    ...(chatbot === null ? [] : [{ label: "Чатбот", value: chatbot, color: CHATBOT_COLOR }]),
    // Requests resolved today may have arrived earlier, so this can't go below 0.
    { label: "Шийдвэрлээгүй", value: Math.max(arrived - staff - ai - (chatbot ?? 0), 0), color: "#DCE3EC" },
  ];
  const isEmpty = slices.every((s) => s.value === 0);
  const dim = (i: number) => hovered !== null && hovered !== i;

  return (
    <div className="flex min-w-[20em] items-center gap-[1.5em]" onMouseLeave={() => setHovered(null)}>
      <div className="size-[5.8em] shrink-0" style={{ filter: "drop-shadow(0 4px 10px rgba(10,30,90,0.25))" }}>
        <PieChart responsive style={{ width: "100%", height: "100%" }}>
          <Pie
            data={isEmpty ? [{ label: "", value: 1, color: "#DCE3EC" }] : slices}
            dataKey="value"
            nameKey="label"
            outerRadius="92%"
            startAngle={90}
            endAngle={-270}
            stroke="#fff"
            strokeWidth={2}
            isAnimationActive={false}
            onMouseEnter={(_, i) => setHovered(i)}
          >
            {(isEmpty ? [{ color: "#DCE3EC" }] : slices).map((s, i) => (
              <Cell key={i} fill={s.color} opacity={dim(i) ? 0.4 : 1} style={{ transition: "opacity .25s" }} />
            ))}
          </Pie>
        </PieChart>
      </div>

      <ul className="flex min-w-0 flex-1 flex-col gap-[0.1em]">
        {slices.map((s, i) => (
          <li
            key={s.label}
            onMouseEnter={() => setHovered(i)}
            className="flex cursor-default items-center justify-between gap-[0.6em] leading-tight transition-opacity duration-300"
            style={{ opacity: dim(i) ? 0.45 : 1 }}
          >
            <span className="flex min-w-0 items-center gap-[0.5em] text-[1.2em] font-medium text-sky-50">
              <span className="size-[0.7em] shrink-0 rounded-full" style={{ background: s.color, boxShadow: "0 0 0 1.5px #fff" }} />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="text-[1.2em] font-bold tabular-nums text-white">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
