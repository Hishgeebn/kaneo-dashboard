import type { Dashboard } from "@/lib/dashboard";
import { decidedShare } from "@/lib/home-charts";

/**
 * «Хэн шийдсэн бэ?»: the period's final decisions on requests that reached the office, Azaa AI vs a staff member, as
 * a big ring (total in the middle) and two large rows; the rule refusals left out of every tile are named on their own
 * line. Look: the original white card (d9ba140) and chart colours: Azaa AI light blue, Ажилтан UFE blue. It takes the
 * free height of the right column (the weekly chart was removed for it).
 */
export function DecidedBy({ decided }: { decided: Dashboard["decided"] }) {
  const share = decided && decidedShare(decided);

  return (
    <section aria-label="Хэн шийдсэн бэ?" className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.5em] bg-raised px-[1.62em] py-[1.39em] shadow-home-card">
      <h2 className="text-[1.74em] font-semibold">Хэн шийдсэн бэ?</h2>
      {!share || !decided ? (
        <p className="my-auto text-[1.75em] text-home-muted">Чатботын өгөгдөл алга</p>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 items-center gap-[2em]">
            <Ring ai={decided.auto} person={decided.person} total={share.total} label={`Azaa AI ${decided.auto} (${share.aiPct}%), Ажилтан ${decided.person} (${share.personPct}%)`} />
            <div className="flex min-w-0 flex-1 flex-col gap-[1.4em]">
              <Row dot="bg-home-ai" name="Azaa AI" count={decided.auto} pct={share.aiPct} />
              <Row dot="bg-home-blue" name="Ажилтан" count={decided.person} pct={share.personPct} />
            </div>
          </div>
          {decided.ruleRejected > 0 && (
            <p className="text-[1.45em] text-home-muted">Үүнээс гадна Azaa дүрмээр шууд {decided.ruleRejected} хүсэлт татгалзсан</p>
          )}
        </>
      )}
    </section>
  );
}

const R = 42; // ring radius in the 100×100 viewBox
const C = 2 * Math.PI * R;

/** A two-part ring: Azaa AI light blue from 12 o'clock clockwise, then Ажилтан blue; the decision count in the middle. */
function Ring({ ai, person, total, label }: { ai: number; person: number; total: number; label: string }) {
  const aiLen = (ai / (ai + person)) * C;
  const gap = ai > 0 && person > 0 ? 1.5 : 0; // a thin white cut between the parts
  return (
    <div role="img" aria-label={label} className="relative aspect-square h-full max-h-[15em] min-h-[8em] shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="13" className="stroke-home-line" />
        {ai > 0 && (
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="13" className="stroke-home-ai" strokeDasharray={`${Math.max(aiLen - gap, 0)} ${C}`} />
        )}
        {person > 0 && (
          <circle
            cx="50" cy="50" r={R} fill="none" strokeWidth="13" className="stroke-home-blue"
            strokeDasharray={`${Math.max(C - aiLen - gap, 0)} ${C}`}
            strokeDashoffset={-aiLen}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-[3.6em] font-extrabold tracking-tight">{total}</span>
        <span className="mt-[0.3em] text-[1.45em] text-home-muted">шийдвэр</span>
      </div>
    </div>
  );
}

/** One side of the split: dot + name and count on the left, the big percent on the right. */
function Row({ dot, name, count, pct }: { dot: string; name: string; count: number; pct: number }) {
  return (
    <div className="flex items-center justify-between gap-[1em]">
      <div className="min-w-0">
        <b className="flex items-center gap-[0.4em] text-[1.9em] leading-tight">
          <span aria-hidden className={`size-[0.5em] shrink-0 rounded-full ${dot}`} />
          {name}
        </b>
        <span className="block text-[1.6em] text-home-muted">{count} хүсэлт</span>
      </div>
      <span className="shrink-0 text-[4em] font-extrabold leading-none tracking-tight">{pct}%</span>
    </div>
  );
}
