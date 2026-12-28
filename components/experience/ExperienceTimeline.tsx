import { workExperience } from "@/lib/profile";
import { ExperienceCard } from "./ExperienceCard";

export function ExperienceTimeline() {
  return (
    <ol className="relative space-y-8 border-l border-[var(--green)] pl-6 sm:pl-8">
      {workExperience.map((job, index) => (
        <li key={job.company} className="relative">
          <span
            aria-hidden="true"
            className="absolute top-5 -left-[calc(1.5rem+5px)] h-2.5 w-2.5 rounded-full border border-[var(--green)] bg-[var(--green)] sm:-left-[calc(2rem+5px)]"
          />
          <ExperienceCard job={job} index={index} />
        </li>
      ))}
    </ol>
  );
}
