import type { Dashboard } from "@/lib/dashboard";
import { decidedShare } from "@/lib/home-charts";

/**
 * «Хэн шийдсэн бэ?»: the period's final decisions on requests that reached the office, Azaa AI vs a staff member;
 * the rule refusals left out of every tile are named on their own line. The board's one bold block:
 * UFE blue, Azaa AI's share in neon, the staff share in white, one two-part bar.
 */
export function DecidedBy({ decided }: { decided: Dashboard["decided"] }) {
  const share = decided && decidedShare(decided);

  return (
    <section aria-label="Хэн шийдсэн бэ?" className="relative flex h-[12.3em] shrink-0 flex-col overflow-hidden bg-brand px-[1.62em] py-[1.39em] text-white">
      <span aria-hidden className="absolute -bottom-[2.32em] -right-[2.32em] size-[10.44em] rotate-45 border-2 border-white/12" />
      <div className="flex items-baseline justify-between gap-[1em]">
        <h2 className="font-heading text-[1.39em] font-bold">Хэн шийдсэн бэ?</h2>
        {share && <p className="text-[1.28em] text-on-brand-muted">{share.total} шийдвэр</p>}
      </div>
      {!share || !decided ? (
        <p className="my-auto text-[1.4em] text-on-brand-muted">Чатботын өгөгдөл алга</p>
      ) : (
        <>
          {decided.ruleRejected > 0 && (
            <p className="mt-[0.3em] text-[1.16em] text-on-brand-muted">Үүнээс гадна Azaa дүрмээр шууд {decided.ruleRejected} хүсэлт татгалзсан</p>
          )}
          <div className="mt-auto flex items-end justify-between gap-[1em]">
            <p className="flex items-end gap-[0.93em]">
              <span className="font-heading text-[4.64em] font-extrabold leading-[0.9] tracking-[-0.025em] text-neon">{share.aiPct}%</span>
              <span className="pb-[0.1em] text-[1.28em] leading-[1.3]">
                <b>Azaa AI</b>
                <br />
                {decided.auto} хүсэлт
              </span>
            </p>
            <p className="flex items-end gap-[0.81em]">
              <span className="pb-[0.1em] text-right text-[1.28em] leading-[1.3]">
                <b>Ажилтан</b>
                <br />
                {decided.person} хүсэлт
              </span>
              <span className="font-heading text-[3.02em] font-bold leading-[0.9]">{share.personPct}%</span>
            </p>
          </div>
          <div
            role="img"
            aria-label={`Azaa AI ${decided.auto} (${share.aiPct}%), Ажилтан ${decided.person} (${share.personPct}%)`}
            className="mt-[0.7em] flex h-[1.04em] gap-[0.23em]"
          >
            {decided.auto > 0 && <span className="bg-neon" style={{ flex: `${decided.auto} 1 0` }} />}
            {decided.person > 0 && <span className="bg-white" style={{ flex: `${decided.person} 1 0` }} />}
          </div>
        </>
      )}
    </section>
  );
}
