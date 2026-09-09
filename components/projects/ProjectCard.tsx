import { FolderGit2 } from "lucide-react";
import type { Project } from "@/lib/profile";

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
    <article className="glitch rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)] p-4 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-[var(--line-bright)] hover:shadow-[0_16px_40px_rgba(93,255,138,0.08)] sm:p-5">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="truncate text-[10px] uppercase tracking-widest text-[var(--text-mute)]">
            drwxr-xr-x {mode} kc staff ./{slug}
          </p>
          <h3 className="mt-1 text-base font-semibold tracking-wide text-[var(--text)] sm:text-lg">
            {project.name}
          </h3>
        </div>
        <p className="shrink-0 text-xs text-[var(--accent)] sm:text-sm">
          {project.dates}
        </p>
      </header>

      <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Stack">
        {project.stack.map((item) => (
          <li
            key={item}
            className="rounded-sm border border-[var(--line-bright)] px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-[var(--accent)]"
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
          className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--text-dim)] transition-colors hover:text-[var(--accent)]"
        >
          <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            source @ {project.github.replace(/^https?:\/\//, "")}
          </span>
        </a>
      ) : null}

      <p className="mt-5 border-t border-[var(--line)] pt-4 text-[10px] uppercase tracking-[0.2em] text-[var(--text-mute)]">
        {"// build log"}
      </p>
      <ul className="mt-3 grid gap-2.5 text-sm leading-relaxed text-[var(--text-dim)]">
        {project.bullets.map((bullet) => (
          <li key={bullet} className="flex items-baseline gap-2">
            <span className="shrink-0 text-[var(--accent)]" aria-hidden="true">
              $
            </span>
            <span>{bullet}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
