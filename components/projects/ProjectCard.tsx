import { FolderGit2 } from "lucide-react";
import type { Project } from "@/lib/profile";
import { Pixelated } from "@/components/ui/Pixelated";

type ProjectCardProps = {
  project: Project;
  index: number;
};

function toBuildSlug(name: string) {
  return name
    .normalize("NFKD")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function ProjectCard({ project, index }: ProjectCardProps) {
  const slug = toBuildSlug(project.name);
  const mode = String(index).padStart(4, "0");

  return (
    <article className="rounded-lg border border-[var(--green)] bg-[var(--black)] p-4 sm:p-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-[10px] uppercase tracking-widest text-[var(--green)]">
            drwxr-xr-x {mode} kc staff ./{slug}
          </p>
          <h3 className="mt-1 text-base font-semibold tracking-wide text-[var(--green)] sm:text-lg">
            {project.name}
          </h3>
        </div>
        <p className="shrink-0 text-xs text-[var(--green)] sm:text-sm">
          {project.dates}
        </p>
      </header>

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Stack">
        {project.stack.map((item) => (
          <li
            key={item}
            className="rounded-sm border border-[var(--green)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--green)]"
          >
            {item}
          </li>
        ))}
      </ul>

      {project.github ? (
        <a
          href={project.github}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${project.name} on GitHub`}
          className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--green)] underline-offset-4 hover:underline"
        >
          <Pixelated className="h-3.5 w-3.5">
            <FolderGit2 />
          </Pixelated>
          <span>
            source @ {project.github.replace(/^https?:\/\//, "")}
          </span>
        </a>
      ) : null}

      <p className="mt-5 border-t border-[var(--green)] pt-4 text-[10px] uppercase tracking-[0.2em] text-[var(--green)]">
        {"// build log"}
      </p>
      <ul className="mt-3 grid gap-2.5 text-sm leading-relaxed text-[var(--green)]">
        {project.bullets.map((bullet) => (
          <li key={bullet} className="flex items-baseline gap-2">
            <span className="shrink-0 text-[var(--green)]" aria-hidden="true">
              $
            </span>
            <span>{bullet}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
