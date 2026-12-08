import { TvShell } from "@/components/tv/TvShell";
import { UfeBand } from "@/components/UfeBand";

/** Same surface and type scale as the board (and never below 16px), so it reads from across the room. */
export default function Loading() {
  return (
    <TvShell min>
      <UfeBand title="Ажлын явц" />
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-[1.2em]">
        <p role="status" className="animate-pulse text-center text-[1.8em] font-semibold text-home-on-dark-muted">
          Ажлын мэдээлэл татаж байна…
        </p>
        <div aria-hidden className="mx-auto h-[1.1em] w-[60%] animate-pulse rounded-[0.25em] bg-white/20" />
        <div aria-hidden className="mx-auto h-[1.1em] w-[45%] animate-pulse rounded-[0.25em] bg-white/20" />
      </div>
    </TvShell>
  );
}
