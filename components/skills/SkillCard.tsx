import { ExternalLink } from "lucide-react";
import { SkillLogo } from "./SkillLogo";
import { getSkillLink } from "@/lib/skill-links";
import { Pixelated } from "@/components/ui/Pixelated";

type SkillCardProps = {
  name: string;
};

export function SkillCard({ name }: SkillCardProps) {
  const href = getSkillLink(name);

  if (!href) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-[var(--green)] bg-[var(--black)] px-3 py-3">
        <SkillLogo name={name} />
        <h3 className="text-sm text-[var(--green)]">{name}</h3>
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${name} official website (opens in a new tab)`}
      className="group flex items-center gap-3 rounded-lg border border-[var(--green)] bg-[var(--black)] px-3 py-3 text-[var(--green)] transition-colors hover:bg-[var(--green)] hover:text-[var(--black)] focus-visible:bg-[var(--green)] focus-visible:text-[var(--black)] focus-visible:outline-none"
    >
      <SkillLogo name={name} />
      <h3 className="min-w-0 flex-1 text-sm">{name}</h3>
      <Pixelated className="h-3.5 w-3.5 shrink-0">
        <ExternalLink />
      </Pixelated>
    </a>
  );
}
