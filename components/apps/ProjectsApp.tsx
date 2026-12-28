import { ProjectDirectory } from "@/components/projects/ProjectDirectory";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { projects } from "@/lib/profile";

export function ProjectsApp() {
  return (
    <>
      <h1 className="sr-only">Project experience</h1>
      <SectionHeader>project experience</SectionHeader>
      <p className="mb-8 text-sm text-[var(--green)]">
        <span className="text-[var(--green)]">$</span> ls -la ~/builds
        <span className="ml-3 text-[var(--green)]">
          total {projects.length}
        </span>
        <span className="blink">_</span>
      </p>
      <ProjectDirectory />
    </>
  );
}
