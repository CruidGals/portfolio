import type { Metadata } from "next";
import { PageShell } from "@/components/layout/PageShell";
import { ProjectDirectory } from "@/components/projects/ProjectDirectory";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { projects } from "@/lib/profile";

export const metadata: Metadata = {
  title: "projects",
  description:
    "Selected systems, machine learning, mobile, and full-stack projects built by Kyle Chiem.",
};

export default function ProjectsPage() {
  return (
    <PageShell path="~/projects" title="builds">
      <h1 className="sr-only">Project experience</h1>
      <SectionHeader>project experience</SectionHeader>
      <p className="mb-8 text-sm text-[var(--text-dim)]">
        <span className="text-[var(--accent)]">$</span> ls -la ~/builds
        <span className="ml-3 text-[var(--text-mute)]">total {projects.length}</span>
        <span className="blink">_</span>
      </p>
      <ProjectDirectory />
    </PageShell>
  );
}
