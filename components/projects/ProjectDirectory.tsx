import { projects } from "@/lib/profile";
import { ProjectCard } from "./ProjectCard";

export function ProjectDirectory() {
  return (
    <ul className="grid gap-5">
      {projects.map((project, index) => (
        <li key={project.name}>
          <ProjectCard project={project} index={index} />
        </li>
      ))}
    </ul>
  );
}
