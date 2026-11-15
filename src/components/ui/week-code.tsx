import { cn } from "@/lib/utils";

interface WeekCodeProps {
  weekId: string;
  className?: string;
}

/** A week id such as W43-10-2026, set as an identifier: mono face, aligned digits. */
export function WeekCode({ weekId, className }: WeekCodeProps) {
  return <span className={cn("font-mono tabular-nums", className)}>{weekId}</span>;
}
