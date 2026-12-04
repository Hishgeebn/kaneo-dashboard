import type { Dashboard } from "@/lib/dashboard";
import { Card } from "./Card";

const icon = (paths: React.ReactNode) => (
  <svg className="size-[55%]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {paths}
  </svg>
);

export function KpiGrid({ kpi }: { kpi: Dashboard["kpi"] }) {
  return (
    <div className="grid h-full grid-cols-3 gap-[0.6em] [&>*]:min-w-0">
      <KpiValueCard
        label="Шийдвэрлэсэн / Нийт"
        value={<>{kpi.resolved} <span className="text-[0.5em] font-semibold text-slate-500">/ {kpi.total ?? "—"}</span></>}
        color="bg-blue-50 text-[#0B63F6]"
        icon={icon(<><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="M22 4 12 14.01l-3-3" /></>)}
      />
      <KpiValueCard
        label="Татгалзсан"
        value={kpi.rejected ?? "—"}
        color="bg-red-50 text-red-500"
        icon={icon(<><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6M9 9l6 6" /></>)}
      />
      <KpiValueCard
        label="Хаах дундаж хугацаа"
        description="Сонгосон хугацаанд ирсэн хүсэлтийг шийдвэрлэх эсвэл татгалзах хүртэлх хугацаа"
        value={<span className="whitespace-normal text-[0.7em]">{kpi.decisionTime.average ?? "—"}</span>}
        color="bg-blue-50 text-[#0B63F6]"
        icon={icon(<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>)}
      />
    </div>
  );
}

function KpiValueCard({ label, value, description, color, icon }: {
  label: string;
  value: React.ReactNode;
  description?: string;
  color: string;
  icon: React.ReactNode;
}) {
  return (
    <Card className="justify-center px-[0.9em] py-[0.4em]">
      <div className="flex items-center gap-[0.6em]">
        <span className={`flex size-[2.2em] shrink-0 items-center justify-center rounded-full ${color}`}>{icon}</span>
        <p className="min-w-0 text-[1.2em] font-medium leading-tight text-slate-500" title={description}>{label}</p>
      </div>
      <p className="mt-[0.1em] whitespace-nowrap text-[3.4em] font-bold leading-none tabular-nums text-slate-800">{value}</p>
    </Card>
  );
}
