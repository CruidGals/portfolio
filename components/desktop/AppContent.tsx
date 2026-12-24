"use client";

import dynamic from "next/dynamic";
import { memo } from "react";
import { BootApp } from "@/components/apps/BootApp";
import type { AppId } from "@/lib/workspace";

const AboutApp = dynamic(() =>
  import("@/components/apps/AboutApp").then((mod) => mod.AboutApp),
);
const BlogApp = dynamic(() =>
  import("@/components/apps/BlogApp").then((mod) => mod.BlogApp),
);
const BlogPostApp = dynamic(() =>
  import("@/components/apps/BlogPostApp").then((mod) => mod.BlogPostApp),
);
const DevApp = dynamic(() =>
  import("@/components/apps/DevApp").then((mod) => mod.DevApp),
);
const ExperienceApp = dynamic(() =>
  import("@/components/apps/ExperienceApp").then((mod) => mod.ExperienceApp),
);
const NotFoundApp = dynamic(() =>
  import("@/components/apps/NotFoundApp").then((mod) => mod.NotFoundApp),
);
const ProjectsApp = dynamic(() =>
  import("@/components/apps/ProjectsApp").then((mod) => mod.ProjectsApp),
);
const SkillsApp = dynamic(() =>
  import("@/components/apps/SkillsApp").then((mod) => mod.SkillsApp),
);

export const AppContent = memo(function AppContent({ id }: { id: AppId }) {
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
});
