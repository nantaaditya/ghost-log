import { cn } from "@/lib/utils";

type MaxWidth = "2xl" | "3xl" | "4xl" | "6xl";

const widthMap: Record<MaxWidth, string> = {
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "6xl": "max-w-6xl",
};

type Props = {
  children: React.ReactNode;
  maxWidth?: MaxWidth;
  className?: string;
};

export function PageShell({ children, maxWidth = "3xl", className }: Props) {
  return (
    <main
      className={cn(
        "mx-auto w-full py-8 sm:py-12 space-y-8",
        // Clear of the notch in landscape; the usual gutter everywhere else.
        "pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] sm:pl-[max(2rem,env(safe-area-inset-left))] sm:pr-[max(2rem,env(safe-area-inset-right))]",
        widthMap[maxWidth],
        className
      )}
    >
      {children}
    </main>
  );
}
