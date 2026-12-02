import Link from "next/link";
import clsx from "clsx";
import { RefreshButton } from "./RefreshButton";

const NAV = [
  { href: "/", label: "Хүсэлтийн тойм", current: false },
  { href: "/tasks?tv=0", label: "Ажлын явц", current: true },
  { href: "/tasks", label: "Дэлгэцийн харагдац", current: false },
];

/** Title, the link back to the request overview, and when the data was loaded. */
export function TasksHeader({ updatedAt }: { updatedAt?: string }) {
  return (
    <header>
      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">Ажлын явц</h1>
      <p className="mt-1 text-sm font-medium text-sky-100/80">Төсөл болон хүн бүрийн ажил хэдэн хувь дууссан бэ</p>
      <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <nav aria-label="Хуудас" className="inline-flex items-center gap-1 rounded-full bg-white p-1 shadow-sm">
          {NAV.map((o) => (
            <Link
              key={o.href}
              href={o.href}
              aria-current={o.current ? "page" : undefined}
              className={clsx(
                "inline-flex min-h-11 items-center rounded-full px-4 text-sm transition-colors",
                o.current
                  ? "bg-[#0B63F6] font-semibold text-white shadow-sm"
                  : "font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-800",
              )}
            >
              {o.label}
            </Link>
          ))}
        </nav>
        <RefreshButton large />
        {updatedAt && <span className="text-sm font-medium text-sky-100/80">Kaneo-оос {updatedAt}-д шинэчилсэн</span>}
      </div>
    </header>
  );
}
