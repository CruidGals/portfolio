import type { Metadata } from "next";
import { ExperienceTimeline } from "@/components/experience/ExperienceTimeline";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/ui/SectionHeader";

export const metadata: Metadata = {
  title: "experience",
  description:
    "Kyle Chiem’s software engineering, machine learning, and research experience across AWS, Adobe, Penn State, and more.",
};

export default function ExperiencePage() {
  return (
    <PageShell path="~/experience" title="work">
      <h1 className="sr-only">Work experience</h1>
      <SectionHeader>work experience</SectionHeader>
      <p className="mb-8 text-sm text-[var(--text-dim)]">
        <span className="text-[var(--accent)]">$</span> cat jobs.log
        <span className="blink">_</span>
      </p>
      <ExperienceTimeline />
    </PageShell>
  );
}
