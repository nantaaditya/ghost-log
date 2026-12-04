import { CircleCheck, Clock, PenLine, type LucideIcon } from "lucide-react";
import { LinkButton } from "@/components/ui/link-button";
import { WeekCode } from "@/components/ui/week-code";
import { cn } from "@/lib/utils";

export type ThisWeekState = "not-started" | "draft" | "submitted";

interface ThisWeekPanelProps {
  weekId: string;
  state: ThisWeekState;
  submittedAt?: Date | null;
}

interface StateCopy {
  icon: LucideIcon;
  tone: string;
  headline: string;
}

// The state is always said in words (the headline); the icon and tint only support it.
const COPY: Record<ThisWeekState, StateCopy> = {
  "not-started": { icon: Clock, tone: "bg-white/20", headline: "Not started" },
  draft: { icon: PenLine, tone: "bg-spot-from text-spot-foreground", headline: "Draft in progress" },
  submitted: { icon: CircleCheck, tone: "bg-white text-hero-from", headline: "Submitted" },
};

// Buttons on the hero are inverted: solid white leads, the second one is only outlined.
const ON_HERO = "bg-white text-hero-from hover:bg-white/90 active:bg-white/80 focus-visible:outline-white";
const ON_HERO_QUIET = "border-white/60 text-hero-foreground hover:bg-white/10 hover:border-white active:bg-white/20 focus-visible:outline-white";

function formatDay(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function noteFor(state: ThisWeekState, submittedAt: Date | null | undefined): string {
  if (state === "not-started") return "Nothing is written for this week yet. A draft is saved in this browser as you type.";
  if (state === "draft") return "Not submitted yet. Your manager sees it once you submit.";
  return submittedAt ? `Sent ${formatDay(submittedAt)}. You can still edit it.` : "You can still edit it.";
}

export default function ThisWeekPanel({ weekId, state, submittedAt }: ThisWeekPanelProps) {
  const { icon: Icon, tone, headline } = COPY[state];

  return (
    <section aria-label="This week" className="rounded-3xl bg-linear-135 from-hero-from to-hero-to p-5 text-hero-foreground shadow-soft sm:p-7">
      <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide">
        <span>This week</span>
        <span aria-hidden="true">·</span>
        <WeekCode weekId={weekId} className="normal-case" />
      </p>

      <h2 className="mt-3 flex items-center gap-3 text-3xl font-bold tracking-tight sm:text-4xl">
        <span aria-hidden="true" className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", tone)}>
          <Icon className="size-5" />
        </span>
        {headline}
      </h2>
      <p className="mt-2 max-w-prose text-[0.85rem] leading-relaxed">{noteFor(state, submittedAt)}</p>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        {state === "not-started" && (
          <LinkButton href="/report/new" size="xl" className={ON_HERO}>
            Write report
          </LinkButton>
        )}
        {state === "draft" && (
          <>
            <LinkButton href={`/report/${weekId}`} size="xl" className={ON_HERO}>
              Continue editing
            </LinkButton>
            <LinkButton href={`/report/${weekId}/view`} variant="outline" size="xl" className={ON_HERO_QUIET}>
              Preview
            </LinkButton>
          </>
        )}
        {state === "submitted" && (
          <>
            <LinkButton href={`/report/${weekId}/view`} size="xl" className={ON_HERO}>
              View report
            </LinkButton>
            <LinkButton href={`/report/${weekId}`} variant="outline" size="xl" className={ON_HERO_QUIET}>
              Edit report
            </LinkButton>
          </>
        )}
      </div>
    </section>
  );
}
