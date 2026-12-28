import { ExperienceTimeline } from "@/components/experience/ExperienceTimeline";
import { SectionHeader } from "@/components/ui/SectionHeader";

export function ExperienceApp() {
  return (
    <>
      <h1 className="sr-only">Work experience</h1>
      <SectionHeader>work experience</SectionHeader>
      <p className="mb-8 text-sm text-[var(--green)]">
        <span className="text-[var(--green)]">$</span> cat jobs.log
        <span className="blink">_</span>
      </p>
      <ExperienceTimeline />
    </>
  );
}
