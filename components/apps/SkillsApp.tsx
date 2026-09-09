import { ConceptChips } from "@/components/skills/ConceptChips";
import { SkillGrid } from "@/components/skills/SkillGrid";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { skills } from "@/lib/profile";

export function SkillsApp() {
  return (
    <>
      <p className="mb-2 text-sm text-[var(--text-dim)]">
        <span className="text-[var(--accent)]">$</span> cat stack.json
        <span className="blink">_</span>
      </p>
      <h1 className="mb-2 text-2xl font-semibold text-[var(--accent)]">
        stack
      </h1>
      <p className="mb-10 max-w-2xl text-sm leading-6 text-[var(--text-dim)]">
        languages, runtimes, and the ideas I actually ship with.
      </p>

      <section className="mb-10">
        <SectionHeader>languages</SectionHeader>
        <SkillGrid items={skills.languages} />
      </section>

      <section className="mb-10">
        <SectionHeader>technologies</SectionHeader>
        <SkillGrid items={skills.technologies} />
      </section>

      <section>
        <SectionHeader>concepts</SectionHeader>
        <ConceptChips concepts={skills.concepts} />
      </section>
    </>
  );
}
