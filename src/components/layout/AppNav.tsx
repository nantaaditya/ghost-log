import Link from "next/link";
import { FilePen, House, MessagesSquare, Shield } from "lucide-react";
import SignOutButton from "@/components/SignOutButton";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { cn } from "@/lib/utils";

type Section = "home" | "report";
type NavProps = { isAdmin: boolean; unreadMessages: number; current: Section };

function itemsFor({ isAdmin, unreadMessages }: NavProps) {
  return [
    { key: "home", label: "Home", href: "/", icon: House, unread: 0 },
    { key: "report", label: "Report", href: "/report/new", icon: FilePen, unread: 0 },
    { key: "coach", label: "1:1", href: "/coach", icon: MessagesSquare, unread: unreadMessages },
    ...(isAdmin ? [{ key: "admin", label: "Admin", href: "/admin", icon: Shield, unread: 0 }] : []),
  ];
}

function linkProps(item: ReturnType<typeof itemsFor>[number], current: Section) {
  return {
    href: item.href,
    "aria-current": item.key === current ? ("page" as const) : undefined,
    "aria-label": item.unread > 0 ? `${item.label}, ${item.unread} unread` : undefined,
  };
}

function Unread({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="rounded-full bg-primary px-1.5 text-[0.65rem] leading-4 font-bold text-primary-foreground">
      {count}
    </span>
  );
}

/** Title bar for every width; the page links live in it from tablet up. */
export function AppTopBar({ userName, ...props }: NavProps & { userName: string }) {
  return (
    <header className="material sticky top-0 z-20 border-b border-border/60 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-15 max-w-6xl items-center gap-2 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] sm:gap-5 sm:pr-[max(2rem,env(safe-area-inset-right))] sm:pl-[max(2rem,env(safe-area-inset-left))]">
        <span className="text-lg font-bold tracking-tight">Alamak</span>
        <nav aria-label="Main" className="hidden gap-1 md:flex">
          {itemsFor(props).map((item) => (
            <Link
              key={item.key}
              {...linkProps(item, props.current)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground active:bg-muted aria-[current=page]:bg-secondary aria-[current=page]:text-secondary-foreground"
            >
              {item.label}
              <Unread count={item.unread} />
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-1">
          <ThemeToggle />
          <span className="hidden truncate px-1 text-sm font-medium sm:inline">{userName}</span>
          <SignOutButton compact />
        </div>
      </div>
    </header>
  );
}

/** Thumb-reach navigation on a phone. The page needs bottom padding to match. */
export function AppTabBar(props: NavProps) {
  return (
    <nav
      aria-label="Main"
      className="material fixed inset-x-0 bottom-0 z-20 flex border-t border-border/60 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
    >
      {itemsFor(props).map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            {...linkProps(item, props.current)}
            className={cn(
              "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-semibold text-muted-foreground",
              "transition-transform active:scale-95 aria-[current=page]:text-primary",
            )}
          >
            <Icon aria-hidden="true" className="size-5" />
            <span className="flex items-center gap-1">
              {item.label}
              <Unread count={item.unread} />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
