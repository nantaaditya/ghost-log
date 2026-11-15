import { CircleCheck, OctagonX, TriangleAlert, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { HEALTH_PILL_LABELS } from "@/lib/report/health-meta";
import type { HealthIndicator } from "@/types/report";

interface HealthStyle {
  icon: LucideIcon;
  tone: string;
}

// Each state has its own shape as well as its own colour, so it still reads without colour vision.
const STYLES: Record<HealthIndicator, HealthStyle> = {
  "on-track": { icon: CircleCheck, tone: "bg-primary/10 text-primary" },
  "at-risk": { icon: TriangleAlert, tone: "bg-accent/20 text-accent-ink" },
  "off-track": { icon: OctagonX, tone: "bg-destructive/10 text-destructive" },
};

interface HealthPillProps {
  value: HealthIndicator;
  className?: string;
}

export function HealthPill({ value, className }: HealthPillProps) {
  const { icon: Icon, tone } = STYLES[value];
  return (
    <span
      data-health={value}
      className={cn(
        "inline-flex h-6 w-fit items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[0.72rem] font-medium",
        tone,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      {HEALTH_PILL_LABELS[value]}
    </span>
  );
}
