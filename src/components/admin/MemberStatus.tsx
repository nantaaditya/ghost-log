import { cn } from "@/lib/utils";

const STATUS: Record<string, { label: string; tone: string }> = {
  active: { label: "Active", tone: "bg-primary/10 text-primary" },
  pending: { label: "Invite pending", tone: "bg-accent/20 text-accent-ink" },
  inactive: { label: "Inactive", tone: "bg-muted text-muted-foreground" },
};

interface MemberStatusProps {
  status: string;
  className?: string;
}

/** A member's account status in words. An unknown status reads as inactive rather than failing. */
export default function MemberStatus({ status, className }: MemberStatusProps) {
  const { label, tone } = STATUS[status] ?? STATUS.inactive;
  return (
    <span className={cn("inline-flex h-6 w-fit items-center rounded-md px-2 text-[0.72rem] font-medium", tone, className)}>
      {label}
    </span>
  );
}
