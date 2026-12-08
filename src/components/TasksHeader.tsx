import { RefreshButton } from "./RefreshButton";

/** The list view's head on the blue gradient: what is shown, when it was loaded, the title and «Шинэчлэх». */
export function TasksHeader({ updatedAt, subtitle = "UFE-ийн бүх төсөл" }: { updatedAt?: string; subtitle?: string }) {
  return (
    <>
      <header className="flex flex-col gap-2 text-white">
        <div className="flex items-center justify-between gap-3 text-sm text-home-on-dark-muted">
          <span className="min-w-0 truncate font-semibold">{subtitle}</span>
          {updatedAt && <span className="shrink-0">Шинэчилсэн {updatedAt}</span>}
        </div>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Ажлын явц</h1>
          <RefreshButton large round />
        </div>
      </header>
    </>
  );
}
