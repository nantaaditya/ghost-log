"use client";

import { useId, useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LIST_SECTIONS, createEmptyItem, type ListSectionKey } from "@/lib/report/section-config";
import ReportItem, { type SectionForm } from "./ReportItem";
import SectionHeader from "./SectionHeader";

interface ReportSectionProps {
  sectionKey: ListSectionKey;
}

export default function ReportSection({ sectionKey }: ReportSectionProps) {
  const spec = LIST_SECTIONS[sectionKey];
  const headingId = useId();
  const { control, getValues } = useFormContext<SectionForm>();
  const { fields, append, remove, insert } = useFieldArray({ control, name: sectionKey });

  // Rows that were already there appear as they are; only ones added from now on animate in.
  const [animateIn, setAnimateIn] = useState(false);

  function handleRemove(index: number) {
    const removed = getValues(`${sectionKey}.${index}`);
    remove(index);
    toast(`Removed ${spec.noun} ${index + 1}`, {
      action: {
        label: "Undo",
        // The list may be shorter by now; put the item back as near as it was.
        onClick: () => {
          setAnimateIn(true);
          insert(Math.min(index, getValues(sectionKey).length), removed);
        },
      },
    });
  }

  return (
    <section id={`section-${sectionKey}`} aria-labelledby={headingId} className="scroll-mt-36 space-y-4">
      <SectionHeader id={headingId} number={spec.number} title={spec.title} helper={spec.helper} />

      {fields.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
          {spec.emptyLabel}
        </p>
      ) : (
        <ol className="space-y-3">
          {fields.map((field, index) => (
            <ReportItem
              key={field.id}
              sectionKey={sectionKey}
              index={index}
              animateIn={animateIn}
              onRemove={() => handleRemove(index)}
            />
          ))}
        </ol>
      )}

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full sm:w-auto"
        onClick={() => {
          setAnimateIn(true);
          append({ ...createEmptyItem(sectionKey) });
        }}
      >
        <Plus />
        {spec.addLabel}
      </Button>
    </section>
  );
}
