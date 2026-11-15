import { cn } from "@/lib/utils";

export interface SectionNavItem {
  /** Anchor id: the section element is `section-<id>`. */
  id: string;
  label: string;
  /** Items in a list section; null for sections that are not lists. */
  count: number | null;
}

interface SectionNavProps {
  items: readonly SectionNavItem[];
  className?: string;
}

function describe(item: SectionNavItem): string | undefined {
  if (!item.count) return undefined;
  return `${item.label}, ${item.count} ${item.count === 1 ? "item" : "items"}`;
}

/** Jump links to each part of the report. A row of chips on a phone, a sticky list on a wide screen. */
export default function SectionNav({ items, className }: SectionNavProps) {
  return (
    <nav
      aria-label="Report sections"
      className={cn(
        "sticky top-0 z-10 -mx-5 border-b border-border bg-background px-5 py-2 sm:-mx-8 sm:px-8",
        "lg:top-8 lg:z-auto lg:mx-0 lg:self-start lg:border-0 lg:bg-transparent lg:p-0",
        className,
      )}
    >
      <ol className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        {items.map((item) => (
          <li key={item.id} className="shrink-0">
            <a
              href={`#section-${item.id}`}
              aria-label={describe(item)}
              className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-[0.8rem] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:min-h-9"
            >
              <span>{item.label}</span>
              {item.count ? (
                <span className="rounded bg-primary/10 px-1.5 font-mono text-[0.7rem] tabular-nums text-primary">
                  {item.count}
                </span>
              ) : null}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
