"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  /** Plain text: the radio's accessible name. */
  label: string;
  /** What is drawn in the segment instead of the plain label (an icon and the same words, say). */
  content?: ReactNode;
}

interface SegmentedRadioProps<T extends string> {
  legend: string;
  value: T;
  onChange: (value: T) => void;
  options: readonly SegmentedOption<T>[];
  className?: string;
}

/** A short list of exclusive choices shown side by side. Native radios, so arrow keys work. */
export default function SegmentedRadio<T extends string>({
  legend,
  value,
  onChange,
  options,
  className,
}: SegmentedRadioProps<T>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={legend}
      className={cn("flex w-full gap-1 rounded-xl bg-muted/60 p-1 sm:inline-flex sm:w-auto", className)}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-[0.8rem] font-medium text-muted-foreground transition-[background-color,box-shadow] duration-150 sm:min-h-9",
            "hover:bg-background/60 hover:text-foreground active:bg-background/80",
            "has-[:checked]:bg-background has-[:checked]:text-foreground has-[:checked]:shadow-sm has-[:checked]:ring-1 has-[:checked]:ring-border",
            "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.content ?? option.label}
        </label>
      ))}
    </div>
  );
}
