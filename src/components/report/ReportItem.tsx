"use client";

import { useId, useState } from "react";
import { Controller, useFormContext, useWatch, type Path } from "react-hook-form";
import { ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { LIST_SECTIONS, summarizeItem, type FieldSpec, type ListSectionKey } from "@/lib/report/section-config";
import type { SprintGoalStatus } from "@/types/report";
import JiraLinksInput from "./JiraLinksInput";
import SegmentedRadio from "./SegmentedRadio";

/** The list sections share one shape here: items are records of strings, plus an optional Jira list. */
export type SectionForm = Record<ListSectionKey, Array<Record<string, unknown>>>;

const SPRINT_STATUSES: readonly SprintGoalStatus[] = ["Achieved", "Ongoing", "Missed"];
const SPRINT_OPTIONS = SPRINT_STATUSES.map((status) => ({ value: status, label: status }));

// Inputs are 16px on a phone so iOS does not zoom the page when one is focused.
const CONTROL_SIZE = "text-base sm:text-sm";

interface ReportItemProps {
  sectionKey: ListSectionKey;
  index: number;
  onRemove: () => void;
}

function Field({ spec, path }: { spec: FieldSpec; path: Path<SectionForm> }) {
  const { register, control } = useFormContext<SectionForm>();
  const id = useId();

  if (spec.kind === "status") {
    return (
      <div className="space-y-1.5">
        <p className="text-[0.8rem] font-medium text-foreground/80">{spec.label}</p>
        <Controller
          control={control}
          name={path}
          render={({ field }) => (
            <SegmentedRadio
              legend={spec.label}
              value={(field.value as SprintGoalStatus | undefined) ?? "Ongoing"}
              onChange={field.onChange}
              options={SPRINT_OPTIONS}
            />
          )}
        />
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{spec.label}</Label>
      {spec.kind === "textarea" ? (
        <Textarea id={id} rows={2} placeholder={spec.placeholder} className={cn("min-h-16", CONTROL_SIZE)} {...register(path)} />
      ) : (
        <Input id={id} placeholder={spec.placeholder} className={CONTROL_SIZE} {...register(path)} />
      )}
    </div>
  );
}

export default function ReportItem({ sectionKey, index, onRemove }: ReportItemProps) {
  const spec = LIST_SECTIONS[sectionKey];
  const { control } = useFormContext<SectionForm>();
  const [open, setOpen] = useState(true);
  const bodyId = useId();

  const values = useWatch({ control, name: `${sectionKey}.${index}` as Path<SectionForm> }) as
    | Record<string, unknown>
    | undefined;
  const pathOf = (name: string) => `${sectionKey}.${index}.${name}` as Path<SectionForm>;

  return (
    <li className="rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-1 pr-1.5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen((current) => !current)}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 rounded-2xl px-4 text-left"
        >
          <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform", !open && "-rotate-90")} />
          <span className="font-mono text-[0.7rem] tabular-nums text-muted-foreground">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="truncate text-[0.85rem] font-medium">{summarizeItem(sectionKey, values ?? {})}</span>
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Remove ${spec.noun} ${index + 1}`}
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </div>

      <div id={bodyId} hidden={!open} className="space-y-4 border-t border-border px-4 py-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {spec.headline.map((field) => (
            <Field key={field.name} spec={field} path={pathOf(field.name)} />
          ))}
        </div>
        {spec.fields.map((field) => (
          <Field key={field.name} spec={field} path={pathOf(field.name)} />
        ))}
        <div className="space-y-1.5">
          <p className="text-[0.8rem] font-medium text-foreground/80">Jira links (optional)</p>
          <Controller
            control={control}
            name={pathOf("jiraLinks")}
            render={({ field }) => (
              <JiraLinksInput value={(field.value as string[] | undefined) ?? []} onChange={field.onChange} />
            )}
          />
        </div>
      </div>
    </li>
  );
}
