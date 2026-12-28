import { Calendar, MapPin } from "lucide-react";
import { TerminalChrome } from "@/components/ui/TerminalChrome";
import type { WorkExperience } from "@/lib/profile";
import { Pixelated } from "@/components/ui/Pixelated";

type ExperienceCardProps = {
  job: WorkExperience;
  index: number;
};

export function ExperienceCard({ job, index }: ExperienceCardProps) {
  const windowId = String(index + 1).padStart(2, "0");

  return (
    <article className="overflow-hidden rounded-lg border border-[var(--green)] bg-[var(--black)]">
      <TerminalChrome className="text-[10px] text-[var(--green)] sm:text-xs">
        job_{windowId}.log — {job.company.toLowerCase()}
      </TerminalChrome>

      <div className="grid gap-4 p-4 sm:p-5">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-wide text-[var(--green)] sm:text-lg">
              {job.company}
            </h3>
            <p className="mt-1 text-sm text-[var(--green)]">{job.role}</p>
          </div>
          <p className="inline-flex shrink-0 items-center gap-1.5 text-xs text-[var(--green)] sm:text-sm">
            <Pixelated className="h-3.5 w-3.5">
              <Calendar />
            </Pixelated>
            <span>{job.dates}</span>
          </p>
        </header>

        <p className="inline-flex items-center gap-1.5 text-xs text-[var(--green)]">
          <Pixelated className="h-3.5 w-3.5">
            <MapPin />
          </Pixelated>
          <span>{job.location}</span>
        </p>

        <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
          {job.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-sm border border-[var(--green)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--green)]"
            >
              {tag}
            </li>
          ))}
        </ul>

        <ul className="grid gap-2.5 text-sm leading-relaxed text-[var(--green)]">
          {job.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2">
              <span
                className="mt-[calc((1lh-0.25rem)/2)] h-1 w-1 shrink-0 rounded-full bg-[var(--green)]"
                aria-hidden="true"
              />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
