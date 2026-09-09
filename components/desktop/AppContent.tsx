import { AboutApp } from "@/components/apps/AboutApp";
import { BlogApp } from "@/components/apps/BlogApp";
import { BlogPostApp } from "@/components/apps/BlogPostApp";
import { BootApp } from "@/components/apps/BootApp";
import { DevApp } from "@/components/apps/DevApp";
import { ExperienceApp } from "@/components/apps/ExperienceApp";
import { NotFoundApp } from "@/components/apps/NotFoundApp";
import { ProjectsApp } from "@/components/apps/ProjectsApp";
import { SkillsApp } from "@/components/apps/SkillsApp";
import type { AppId } from "@/lib/workspace";

export function AppContent({ id }: { id: AppId }) {
  if (id.startsWith("blog:")) {
    return <BlogPostApp slug={id.slice("blog:".length)} />;
  }

  switch (id) {
    case "boot":
      return <BootApp />;
    case "about":
      return <AboutApp />;
    case "experience":
      return <ExperienceApp />;
    case "projects":
      return <ProjectsApp />;
    case "skills":
      return <SkillsApp />;
    case "blog":
      return <BlogApp />;
    case "dev":
      return <DevApp />;
    case "not-found":
      return <NotFoundApp />;
  }
}
