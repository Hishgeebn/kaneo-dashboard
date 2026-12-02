import type { Dashboard } from "@/lib/dashboard";
import { TodayPie } from "./TodayPie";

/** «Өнөөдөр»: today's arrivals and resolutions. A normal grid tile (blue, as it always was). */
export function TodayCard({ today, chatbot }: { today: Dashboard["today"]; chatbot: boolean }) {
  return (
    <section
      aria-label="Өнөөдөр"
      className="flex h-full min-h-0 flex-col justify-between gap-[0.4em] rounded-3xl border border-white/20 bg-gradient-to-b from-[#3D86F8]/95 to-[#0B63F6]/95 px-[1em] py-[0.7em] text-white shadow-xl shadow-blue-900/20"
    >
      <div className="flex items-baseline justify-between gap-[1em]">
        <h2 className="text-[1.3em] font-semibold uppercase tracking-wider text-sky-50">Өнөөдөр</h2>
        <p className="text-[1.15em] font-medium text-sky-100">{today.label}</p>
      </div>
      <div className="flex gap-[2.2em]">
        <Stat label="Ирсэн" value={today.arrived} />
        <Stat label="Шийдвэрлэсэн" value={today.staff + today.ai + today.chatbot} />
      </div>
      <TodayPie arrived={today.arrived} staff={today.staff} ai={today.ai} chatbot={chatbot ? today.chatbot : null} />
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="text-[1.2em] font-medium leading-tight text-sky-100">{label}</p>
      <p className="text-[3em] font-bold leading-none tabular-nums">{value}</p>
    </div>
  );
}
