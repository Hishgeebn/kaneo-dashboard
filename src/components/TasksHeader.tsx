import { RefreshButton } from "./RefreshButton";

/** The list view's navy band (slanted bottom edge, as in the mock): what is shown, when it was loaded, the title and «Шинэчлэх». */
export function TasksHeader({ updatedAt, subtitle = "UFE-ийн бүх төсөл" }: { updatedAt?: string; subtitle?: string }) {
  return (
    <>
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[150px] bg-navy [clip-path:polygon(0_0,100%_0,100%_78%,0_100%)]" />
      <header className="flex flex-col gap-2 text-white">
        <div className="flex items-center justify-between gap-3 text-sm text-on-navy-muted">
          <span className="min-w-0 truncate font-semibold">{subtitle}</span>
          {updatedAt && <span className="shrink-0">Шинэчилсэн {updatedAt}</span>}
        </div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-heading text-2xl font-bold">Ажлын явц</h1>
          <RefreshButton large />
        </div>
      </header>
    </>
  );
}
