import Link from "next/link";
import { cn } from "@/lib/utils";

export type AdminSection = "overview" | "recap" | "announcements" | "settings";

const SECTIONS: ReadonlyArray<{ id: AdminSection; href: string; label: string }> = [
  { id: "overview", href: "/admin", label: "Overview" },
  { id: "recap", href: "/admin/recap", label: "Recap" },
  { id: "announcements", href: "/admin/announcements", label: "Announcements" },
  { id: "settings", href: "/admin/settings", label: "Settings" },
];

const OUTBOUND: ReadonlyArray<{ href: string; label: string }> = [
  { href: "/coach", label: "1:1s" },
  { href: "/", label: "Member dashboard" },
];

const LINK = "flex min-h-11 items-center whitespace-nowrap px-3 text-[0.85rem] font-medium transition-colors";

interface AdminNavProps {
  current: AdminSection;
}

/** The admin area's own navigation, so every admin page has the same way around instead of its own link row. */
export default function AdminNav({ current }: AdminNavProps) {
  return (
    <nav aria-label="Admin sections" className="-mx-5 border-b border-border px-5 sm:-mx-8 sm:px-8">
      <ul className="flex gap-1 overflow-x-auto">
        {SECTIONS.map((section) => (
          <li key={section.id}>
            <Link
              href={section.href}
              aria-current={section.id === current ? "page" : undefined}
              className={cn(
                LINK,
                "-mb-px border-b-2",
                section.id === current
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {section.label}
            </Link>
          </li>
        ))}
        {OUTBOUND.map((link, index) => (
          <li key={link.href} className={index === 0 ? "ml-auto" : undefined}>
            <Link href={link.href} className={cn(LINK, "text-muted-foreground hover:text-foreground")}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
