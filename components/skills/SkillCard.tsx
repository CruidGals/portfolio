import { ExternalLink } from "lucide-react";
import { SkillLogo } from "./SkillLogo";
import { getSkillLink } from "@/lib/skill-links";

type SkillCardProps = {
  name: string;
};

export function SkillCard({ name }: SkillCardProps) {
  const href = getSkillLink(name);

  if (!href) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)]/70 px-3 py-3">
        <SkillLogo name={name} />
        <h3 className="text-sm text-[var(--text)]">{name}</h3>
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name} official website (opens in a new tab)`}
      className="group flex items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)]/70 px-3 py-3 transition-[border-color,background-color,transform] hover:-translate-y-0.5 hover:border-[var(--line-bright)] hover:bg-[var(--panel-elevated)] focus-visible:border-[var(--accent)] focus-visible:outline-none"
    >
      <SkillLogo name={name} />
      <h3 className="min-w-0 flex-1 text-sm text-[var(--text)]">{name}</h3>
      <ExternalLink
        className="h-3.5 w-3.5 shrink-0 text-[var(--text-mute)] transition-colors group-hover:text-[var(--accent)]"
        aria-hidden="true"
      />
    </a>
  );
}
