import { Calendar, GraduationCap, MapPin } from "lucide-react";
import { TerminalChrome } from "@/components/ui/TerminalChrome";
import { profile } from "@/lib/profile";
import { Pixelated } from "@/components/ui/Pixelated";

export function EducationCard() {
  const { education } = profile;

  return (
    <article className="overflow-hidden rounded-lg border border-[var(--green)] bg-[var(--black)]">
      <TerminalChrome className="text-[10px] text-[var(--green)] sm:text-xs">
        edu.log — penn-state
      </TerminalChrome>

      <div className="grid gap-4 p-4 sm:p-5">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-wide text-[var(--green)] sm:text-lg">
              {education.school}
            </h3>
            <p className="mt-1 inline-flex items-start gap-1.5 text-sm text-[var(--green)]">
              <Pixelated className="mt-0.5 h-3.5 w-3.5 shrink-0">
                <GraduationCap />
              </Pixelated>
              <span>{education.degree}</span>
            </p>
          </div>
          <p className="inline-flex shrink-0 items-center gap-1.5 text-xs text-[var(--green)] sm:text-sm">
            <Pixelated className="h-3.5 w-3.5">
              <Calendar />
            </Pixelated>
            <span>{education.dates}</span>
          </p>
        </header>

        <p className="inline-flex items-center gap-1.5 text-xs text-[var(--green)]">
          <Pixelated className="h-3.5 w-3.5">
            <MapPin />
          </Pixelated>
          <span>{education.location}</span>
        </p>

        <p className="text-sm text-[var(--green)]">
          <span className="text-[var(--green)]">gpa</span>{" "}
          <span className="text-[var(--green)]">{education.gpa}</span>
        </p>

        <ul className="flex flex-wrap gap-1.5" aria-label="Coursework">
          {education.coursework.map((course) => (
            <li
              key={course}
              className="rounded-sm border border-[var(--green)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--green)]"
            >
              {course}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
