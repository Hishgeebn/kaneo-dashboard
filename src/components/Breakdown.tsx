import type { Dashboard, Ranked } from "@/lib/dashboard";
import { Card } from "./Card";

export function Breakdown({ data }: { data: Dashboard }) {
  return (
    <Card className="px-[1em] py-[0.8em]">
      <h2 className="mb-[0.4em] text-[1.4em] font-semibold text-slate-800">Хүсэлтийн задаргаа</h2>
      <div className="grid min-h-0 flex-1 grid-rows-2 gap-[0.6em]">
        <RankedList title="Хамгийн их ирсэн хүсэлтүүд" total={data.kpi.total} items={data.topTypes} dot="bg-[#0B63F6]" text="text-[#0B63F6]" />
        <RankedList title="Татгалзсан шалтгаанууд" total={data.kpi.rejected} items={data.rejectReasons} dot="bg-red-400" text="text-red-500" />
      </div>
    </Card>
  );
}

/** TV screen: no scrolling, so each list shows only the first rows that fit (the total above counts them all). */
const SHOWN = 3;

type Props = {
  title: string;
  total: number;
  items: Ranked[];
  dot: string;
  text: string;
};

function RankedList({ title, total, items, dot, text }: Props) {
  return (
    <div className="flex min-h-0 min-w-0 flex-col rounded-2xl bg-slate-50/80 p-[0.7em] ring-1 ring-slate-100">
      <div className="flex items-start justify-between gap-[0.5em] border-b border-slate-200/70 pb-[0.3em] text-[1.2em]">
        <span className="flex min-w-0 items-start gap-[0.4em]">
          <span className={`mt-[0.4em] size-[0.5em] shrink-0 rounded-full ${dot}`} />
          <h3 className="font-semibold leading-tight text-balance text-slate-800">{title}</h3>
        </span>
        <span className={`shrink-0 text-[1.25em] font-bold leading-none tabular-nums ${text}`}>{total}</span>
      </div>
      <ul className="min-h-0 divide-y divide-slate-200/60 overflow-hidden">
        {items.length === 0 && <li className="py-[0.3em] text-[1.2em] text-slate-500">Мэдээлэл алга</li>}
        {items.slice(0, SHOWN).map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-[0.6em] py-[0.3em] transition-colors hover:bg-white/70">
            <span className="min-w-0 text-[1.2em] font-medium leading-tight text-slate-600">{item.label}</span>
            <span className={`shrink-0 text-[1.5em] font-bold leading-none tabular-nums ${text}`}>{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
