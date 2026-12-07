import clsx from "clsx";
import { initials, toneOf } from "@/lib/tasks-progress";

/** Written out in full so Tailwind sees every class. Identity colours, never status. */
const TONES: Record<number, string> = {
  1: "bg-tone-1",
  2: "bg-tone-2",
  3: "bg-tone-3",
  4: "bg-tone-4",
  5: "bg-tone-5",
  6: "bg-tone-6",
};

const SIZES = {
  sm: { box: "size-[2.2em]", text: "text-[0.93em]" }, // the avatar stack in the person menu
  md: { box: "size-[2.32em]", text: "text-[1.16em]" }, // a row
  lg: { box: "size-[4.64em]", text: "font-heading text-[1.97em]" }, // the person card
};

/** A person's round avatar: ink initials on their stable pastel tone; «Хариуцагчгүй» gets a muted ring and «?». */
export function Avatar({ personKey, name, size = "md", className }: { personKey: string; name: string; size?: keyof typeof SIZES; className?: string }) {
  const tone = toneOf(personKey);
  return (
    <span
      aria-hidden
      className={clsx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold",
        SIZES[size].box,
        tone ? `${TONES[tone]} text-ink` : "bg-raised text-ink-muted ring-1 ring-ink-muted/60",
        className,
      )}
    >
      <span className={clsx("leading-none", SIZES[size].text)}>{tone ? initials(name) : "?"}</span>
    </span>
  );
}
