interface SectionHeaderProps {
  id: string;
  title: string;
  /** The section's number in the report, shown in the mono face. Omit for an unnumbered section. */
  number?: number;
  helper?: string;
}

export default function SectionHeader({ id, title, number, helper }: SectionHeaderProps) {
  return (
    <header className="space-y-1">
      <div className="flex items-baseline gap-3">
        {number !== undefined && (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {String(number).padStart(2, "0")}
          </span>
        )}
        <h2 id={id} className="text-lg font-semibold tracking-tight">
          {title}
        </h2>
      </div>
      {helper && <p className="max-w-prose text-[0.8rem] leading-relaxed text-muted-foreground">{helper}</p>}
    </header>
  );
}
