import type { Dashboard, Ranked } from "@/lib/dashboard";
import { Card } from "./Card";

export function Breakdown({ data }: { data: Dashboard }) {
  return (
    <Card className="px-[1em] py-[0.8em]">
      <div className="grid min-h-0 flex-1">
        <RankedList title="Татгалзсан хүсэлтийн төрлүүд" total={data.kpi.rejected} items={data.rejectedTypes} dot="bg-red-400" text="text-red-500" />
      </div>
    </Card>
  );
}

type Props = {
  title: string;
  total: number | null;
  items: Ranked[];
  dot: string;
  text: string;
};

function RankedList({ title, total, items, dot, text }: Props) {
  return (
    <div className="flex min-h-0 min-w-0 flex-col rounded-2xl bg-slate-50/80 p-[0.7em] ring-1 ring-slate-100">
      <div className="flex items-start justify-between gap-[0.7em] border-b border-slate-200/70 pb-[0.44em]">
        <span className="flex min-w-0 items-start gap-[0.58em]">
          <span className={`mt-[0.58em] size-[0.72em] shrink-0 rounded-full ${dot}`} />
          <h2 className="text-[1.65em] font-semibold leading-tight text-balance text-slate-800">{title}</h2>
        </span>
        <span className={`shrink-0 text-[1.8em] font-bold leading-none tabular-nums ${text}`}>{total ?? "—"}</span>
      </div>
      <ul className="min-h-0 divide-y divide-slate-200/60 overflow-hidden">
        {items.length === 0 && <li className="py-[0.3em] text-[1.45em] text-slate-500">Мэдээлэл алга</li>}
        {items.map(({ label, value }) => (
          <li key={label} className="flex items-center justify-between gap-[0.6em] py-[0.3em] transition-colors hover:bg-white/70">
            <span className="min-w-0 truncate text-[1.45em] font-medium leading-tight text-slate-600" title={label}>{label}</span>
            <span className={"shrink-0 text-[1.8em] font-bold leading-none tabular-nums " + text}>{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
