"use client";

import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import { useEffect, useEffectEvent, useId, useRef, useState, useSyncExternalStore } from "react";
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

/** From here up there is room for the sections, the editor and the preview side by side. */
const WIDE_QUERY = "(min-width: 1280px)";

function watchWidth(onChange: () => void) {
  if (typeof matchMedia !== "function") return () => {};
  const query = matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const isWideNow = () => typeof matchMedia === "function" && matchMedia(WIDE_QUERY).matches;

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
  const [tab, setTab] = useState("edit");
  const wide = useSyncExternalStore(watchWidth, isWideNow, () => false);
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
  const { control, register, handleSubmit, reset, getValues } = form;
  // defaultValues above fills every key, so the watched values are a whole ReportData.
  const values = useWatch({ control }) as ReportData;

  const { draftRestored, setDraftRestored, lastSaved, clearDraft } = useReportDraft({
    weekId: currentWeekId,
    hasInitial: Boolean(initial),
    values,
    reset,
  });

  function startFresh() {
    const discarded = getValues();
    reset(defaultValues);
    setDraftRestored(false);
    toast("Draft discarded", {
      action: {
        label: "Undo",
        onClick: () => {
          reset(discarded);
          setDraftRestored(true);
        },
      },
    });
  }

  const announceDraft = useEffectEvent(() => {
    toast("Draft restored", {
      id: `draft-${currentWeekId}`,
      description: "Picked up where you left off in this browser.",
      action: { label: "Start fresh", onClick: startFresh },
    });
  });

  const announced = useRef(false);
  useEffect(() => {
    if (!draftRestored || announced.current) return;
    announced.current = true;
    announceDraft();
  }, [draftRestored]);

  async function submit(data: ReportData) {
    setSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit(data);
      clearDraft();
      toast.success(initial ? "Report updated" : "Report submitted", { description: currentWeekId });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to submit report — please try again";
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  // Without the leading metadata block: it belongs to the stored file, not to what a person reads.
  const preview = serializeReport({ ...values, reporterName }).replace(/^---\n[\s\S]*?\n---\n/, "");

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

  const previewCard = (
    <Card>
      <CardContent className="prose prose-sm max-w-none p-4 dark:prose-invert sm:p-6">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{preview}</ReactMarkdown>
      </CardContent>
    </Card>
  );

  return (
    <PageShell maxWidth={wide ? "6xl" : "4xl"} className="space-y-4">
      <PageHeader
        title="Weekly Report"
        subtitle={currentWeekId}
        leading={
          backHref ? (
            <LinkButton href={backHref} variant="ghost" size="lg" className="-ml-3 px-3">← Back</LinkButton>
          ) : undefined
        }
        actions={draftRestored ? <Badge variant="outline">Draft restored</Badge> : undefined}
      />

      <Tabs value={wide ? "edit" : tab} onValueChange={(next) => setTab(String(next))}>
        {/* Conditions stay in their own slots, so crossing the breakpoint never remounts the editor. */}
        <div className={wide ? "grid grid-cols-[minmax(0,1fr)_minmax(0,24rem)] items-start gap-8" : "contents"}>
        {!wide && (
          <TabsList className="grid w-full grid-cols-2 group-data-horizontal/tabs:h-12">
            <TabsTrigger value="edit">Edit</TabsTrigger>
            <TabsTrigger value="preview">Preview</TabsTrigger>
          </TabsList>
        )}

        <TabsContent value="edit">
          <FormProvider {...form}>
            <form onSubmit={handleSubmit(submit)}>
              <div className="lg:grid lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-10">
                <SectionNav items={navItems} />

                <div className="min-w-0 space-y-12 py-6">
                  <section id="section-health" aria-labelledby={healthHeadingId} className="scroll-mt-36 space-y-3">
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

                  <section id="section-lookAhead" aria-labelledby={lookAheadHeadingId} className="scroll-mt-36 space-y-4">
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

                  <section id="section-ghibah" aria-labelledby={ghibahHeadingId} className="scroll-mt-36 space-y-4">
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

        {!wide && <TabsContent value="preview">{previewCard}</TabsContent>}
        {wide && (
          <aside aria-label="Live preview" className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain">
            <p className="mb-2 text-[0.8rem] text-muted-foreground">What your manager will see</p>
            {previewCard}
          </aside>
        )}
        </div>
      </Tabs>
    </PageShell>
  );
}
