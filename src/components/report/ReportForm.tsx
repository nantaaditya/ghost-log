"use client";

import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import { useId, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { HealthPill } from "@/components/ui/health-pill";
import { Label } from "@/components/ui/label";
import { LinkButton } from "@/components/ui/link-button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { PageShell } from "@/components/layout/PageShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { HEALTH_PILL_LABELS } from "@/lib/report/health-meta";
import { LIST_SECTIONS, LIST_SECTION_KEYS } from "@/lib/report/section-config";
import { SECTION_META } from "@/lib/report/section-meta";
import { serializeReport } from "@/lib/markdown/serialize";
import { getCurrentWeekId } from "@/lib/week/iso-week";
import type { HealthIndicator, ReportData } from "@/types/report";
import ReportSection from "./ReportSection";
import SectionHeader from "./SectionHeader";
import SectionNav, { type SectionNavItem } from "./SectionNav";
import SegmentedRadio from "./SegmentedRadio";
import SubmitBar from "./SubmitBar";
import { useReportDraft } from "./use-report-draft";

const HEALTH_STATES: readonly HealthIndicator[] = ["on-track", "at-risk", "off-track"];
const HEALTH_OPTIONS = HEALTH_STATES.map((state) => ({
  value: state,
  label: HEALTH_PILL_LABELS[state],
  content: <HealthPill value={state} />,
}));

// Inputs are 16px on a phone so iOS does not zoom the page when one is focused.
const CONTROL_SIZE = "text-base sm:text-sm";

type Props = {
  reporterName: string;
  weekId?: string;
  initial?: Partial<ReportData>;
  backHref?: string;
  onSubmit: (data: ReportData) => Promise<void>;
};

export default function ReportForm({ reporterName, weekId, initial, backHref, onSubmit }: Props) {
  const currentWeekId = weekId ?? getCurrentWeekId();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const healthHeadingId = useId();
  const lookAheadHeadingId = useId();
  const ghibahHeadingId = useId();

  const defaultValues: ReportData = {
    reporterName,
    weekId: currentWeekId,
    healthIndicator: "on-track",
    escalations: [],
    productionHealth: [],
    techDebt: [],
    delivery: [],
    lookAhead: { priority1: "", priority2: "" },
    ghibah: "",
    ...initial,
  };

  const form = useForm<ReportData>({ defaultValues });
  const { control, register, handleSubmit, reset } = form;
  // defaultValues above fills every key, so the watched values are a whole ReportData.
  const values = useWatch({ control }) as ReportData;

  const { draftRestored, lastSaved, clearDraft } = useReportDraft({
    weekId: currentWeekId,
    hasInitial: Boolean(initial),
    values,
    reset,
  });

  async function submit(data: ReportData) {
    setSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit(data);
      clearDraft();
      toast.success("Report submitted");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to submit report — please try again";
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const preview = serializeReport({ ...values, reporterName });

  const navItems: SectionNavItem[] = [
    { id: "health", label: "Health", count: null },
    ...LIST_SECTION_KEYS.map((key) => ({
      id: key,
      label: LIST_SECTIONS[key].shortTitle,
      count: values[key]?.length ?? 0,
    })),
    { id: "lookAhead", label: "Look ahead", count: null },
    { id: "ghibah", label: "Ghibah", count: null },
  ];

  return (
    <PageShell maxWidth="4xl" className="space-y-4">
      <PageHeader
        title="Weekly Report"
        subtitle={currentWeekId}
        leading={
          backHref ? (
            <LinkButton href={backHref} variant="ghost" size="sm">← Back</LinkButton>
          ) : undefined
        }
        actions={draftRestored ? <Badge variant="outline">Draft restored</Badge> : undefined}
      />

      <Tabs defaultValue="edit">
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="edit">Edit</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>

        <TabsContent value="edit">
          <FormProvider {...form}>
            <form onSubmit={handleSubmit(submit)}>
              <div className="lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-10">
                <SectionNav items={navItems} />

                <div className="min-w-0 space-y-12 py-6">
                  <section id="section-health" aria-labelledby={healthHeadingId} className="scroll-mt-24 space-y-3">
                    <SectionHeader
                      id={healthHeadingId}
                      title="Overall health"
                      helper="Your team's status at a glance — the first signal your manager reads."
                    />
                    <Controller
                      control={control}
                      name="healthIndicator"
                      render={({ field }) => (
                        <SegmentedRadio
                          legend="Overall health"
                          value={field.value}
                          onChange={field.onChange}
                          options={HEALTH_OPTIONS}
                        />
                      )}
                    />
                  </section>

                  {LIST_SECTION_KEYS.map((key) => (
                    <ReportSection key={key} sectionKey={key} />
                  ))}

                  <section id="section-lookAhead" aria-labelledby={lookAheadHeadingId} className="scroll-mt-24 space-y-4">
                    <SectionHeader
                      id={lookAheadHeadingId}
                      number={SECTION_META.lookAhead.number}
                      title={SECTION_META.lookAhead.title}
                      helper={SECTION_META.lookAhead.helper}
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="look-ahead-1">
                        Priority 1 <span className="font-normal text-muted-foreground">(optional)</span>
                      </Label>
                      <Textarea
                        id="look-ahead-1"
                        rows={2}
                        placeholder="What is the top priority next week?"
                        className={`min-h-16 ${CONTROL_SIZE}`}
                        {...register("lookAhead.priority1")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="look-ahead-2">
                        Priority 2 <span className="font-normal text-muted-foreground">(optional)</span>
                      </Label>
                      <Textarea
                        id="look-ahead-2"
                        rows={2}
                        placeholder="What is the second priority next week?"
                        className={`min-h-16 ${CONTROL_SIZE}`}
                        {...register("lookAhead.priority2")}
                      />
                    </div>
                  </section>

                  <section id="section-ghibah" aria-labelledby={ghibahHeadingId} className="scroll-mt-24 space-y-4">
                    <SectionHeader
                      id={ghibahHeadingId}
                      number={SECTION_META.ghibah.number}
                      title={SECTION_META.ghibah.title}
                      helper={SECTION_META.ghibah.helper}
                    />
                    <div className="space-y-1.5">
                      <Label htmlFor="ghibah-note">Casual notes</Label>
                      <Textarea
                        id="ghibah-note"
                        rows={5}
                        placeholder="Cerita seru minggu ini…"
                        className={`min-h-28 ${CONTROL_SIZE}`}
                        {...register("ghibah")}
                      />
                    </div>
                  </section>
                </div>
              </div>

              <SubmitBar submitting={submitting} error={submitError} lastSaved={lastSaved} />
            </form>
          </FormProvider>
        </TabsContent>

        <TabsContent value="preview">
          <Card>
            <CardContent className="p-4 sm:p-6 prose prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{preview}</ReactMarkdown>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}
