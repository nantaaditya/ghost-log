import { BookOpen, ChevronDown } from "lucide-react";
import { SECTION_META, GUIDE_PRINCIPLES } from "@/lib/report/section-meta";

/** The writing guide, closed until someone wants it, so it never competes with the main action. */
export default function CommunicationGuide() {
  return (
    <details className="group rounded-2xl border border-border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-[0.85rem] font-medium [&::-webkit-details-marker]:hidden">
        <BookOpen aria-hidden="true" className="size-4 text-muted-foreground" />
        Writing guide
        <ChevronDown
          aria-hidden="true"
          className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>

      <div className="space-y-5 border-t border-border px-4 py-4">
        <div className="space-y-1.5 rounded-xl bg-muted p-3 text-[0.8rem] leading-relaxed">
          <p className="font-medium">{GUIDE_PRINCIPLES.purpose}</p>
          <p className="text-muted-foreground">{GUIDE_PRINCIPLES.bluf}</p>
          <p className="text-muted-foreground">{GUIDE_PRINCIPLES.empty}</p>
        </div>

        <ol className="space-y-3">
          {Object.values(SECTION_META).map((section) => (
            <li key={section.number} className="flex gap-3 text-[0.8rem]">
              <span className="font-mono tabular-nums text-muted-foreground">
                {String(section.number).padStart(2, "0")}
              </span>
              <div>
                <p className="font-medium">{section.title}</p>
                <p className="mt-0.5 text-muted-foreground">{section.helper}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-muted-foreground">How to submit</p>
          <ol className="list-inside list-decimal space-y-1.5 text-[0.8rem] text-muted-foreground">
            <li>
              Click <strong className="font-medium text-foreground">Write report</strong> to open the form.
            </li>
            <li>Fill in the sections. Empty ones are skipped.</li>
            <li>
              Use <strong className="font-medium text-foreground">Preview</strong> to review before submitting.
            </li>
            <li>
              Click <strong className="font-medium text-foreground">Submit Report</strong>. It is saved to OneDrive.
            </li>
          </ol>
        </div>
      </div>
    </details>
  );
}
