import { SkillLogo } from "./SkillLogo";

type SkillCardProps = {
  name: string;
};

export function SkillCard({ name }: SkillCardProps) {
  return (
    <article className="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)]/70 px-3 py-3">
      <SkillLogo name={name} />
      <h3 className="text-sm text-[var(--text)]">{name}</h3>
    </article>
  );
}
