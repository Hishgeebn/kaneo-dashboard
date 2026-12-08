import type { Dashboard } from "@/lib/dashboard";
import { decidedShare } from "@/lib/home-charts";

/**
 * «Хэн шийдсэн бэ?»: the period's final decisions on requests that reached the office, Azaa AI vs a staff member;
 * the rule refusals left out of every tile are named on their own line. Look: the original white card (d9ba140) with
 * its chart colours: Azaa AI light blue, Ажилтан UFE blue, one two-part bar.
 */
export function DecidedBy({ decided }: { decided: Dashboard["decided"] }) {
  const share = decided && decidedShare(decided);

  return (
    <section aria-label="Хэн шийдсэн бэ?" className="relative flex h-[12.3em] shrink-0 flex-col overflow-hidden rounded-[1.5em] bg-raised px-[1.62em] py-[1.39em] shadow-home-card">
      <div className="flex items-baseline justify-between gap-[1em]">
        <h2 className="text-[1.39em] font-semibold">Хэн шийдсэн бэ?</h2>
        {share && <p className="text-[1.28em] text-home-muted">{share.total} шийдвэр</p>}
      </div>
      {!share || !decided ? (
        <p className="my-auto text-[1.4em] text-home-muted">Чатботын өгөгдөл алга</p>
      ) : (
        <>
          {decided.ruleRejected > 0 && (
            <p className="mt-[0.3em] text-[1.16em] text-home-muted">Үүнээс гадна Azaa дүрмээр шууд {decided.ruleRejected} хүсэлт татгалзсан</p>
          )}
          <div className="mt-auto flex items-end justify-between gap-[1em]">
            <p className="flex items-end gap-[0.93em]">
              <span className="text-[4.64em] font-extrabold leading-[0.9] tracking-tight">{share.aiPct}%</span>
              <span className="pb-[0.1em] text-[1.28em] leading-[1.3]">
                <Legend dot="bg-home-ai">Azaa AI</Legend>
                <span className="block text-home-muted">{decided.auto} хүсэлт</span>
              </span>
            </p>
            <p className="flex items-end gap-[0.81em]">
              <span className="pb-[0.1em] text-right text-[1.28em] leading-[1.3]">
                <Legend dot="bg-home-blue" className="justify-end">Ажилтан</Legend>
                <span className="block text-home-muted">{decided.person} хүсэлт</span>
              </span>
              <span className="text-[3.02em] font-bold leading-[0.9]">{share.personPct}%</span>
            </p>
          </div>
          <div
            role="img"
            aria-label={`Azaa AI ${decided.auto} (${share.aiPct}%), Ажилтан ${decided.person} (${share.personPct}%)`}
            className="mt-[0.7em] flex h-[1.04em] gap-[0.23em]"
          >
            {decided.auto > 0 && <span className="rounded-full bg-linear-to-b from-home-ai-light to-home-ai" style={{ flex: `${decided.auto} 1 0` }} />}
            {decided.person > 0 && <span className="rounded-full bg-linear-to-b from-home-blue-light to-home-blue" style={{ flex: `${decided.person} 1 0` }} />}
          </div>
        </>
      )}
    </section>
  );
}

/** The original chart legend: a small round dot, then the name. */
const Legend = ({ dot, className = "", children }: { dot: string; className?: string; children: React.ReactNode }) => (
  <b className={`flex items-center gap-[0.4em] ${className}`}>
    <span aria-hidden className={`size-[0.5em] shrink-0 rounded-full ${dot}`} />
    {children}
  </b>
);
