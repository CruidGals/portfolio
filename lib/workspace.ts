import { getPostBySlug } from "@/lib/blog";

export type WorkspaceIcon =
  | "boot"
  | "about"
  | "experience"
  | "projects"
  | "skills"
  | "blog"
  | "dev"
  | "post"
  | "not-found";

export type StaticAppId =
  | "boot"
  | "about"
  | "experience"
  | "projects"
  | "skills"
  | "blog"
  | "dev"
  | "not-found";

export type AppId = StaticAppId | `blog:${string}`;

export type WorkspaceApp = {
  id: AppId;
  name: string;
  href: string;
  path: string;
  title: string;
  icon: WorkspaceIcon;
  width: number;
  height: number;
  requiresDev?: boolean;
  desktop?: boolean;
};

const appDetails: Record<
  Exclude<StaticAppId, "not-found">,
  Omit<WorkspaceApp, "id">
> = {
  boot: {
    name: "boot",
    href: "/",
    path: "~/kyle.chiem",
    title: "boot",
    icon: "boot",
    width: 980,
    height: 720,
    desktop: true,
  },
  about: {
    name: "about",
    href: "/about",
    path: "~/about",
    title: "whoami",
    icon: "about",
    width: 840,
    height: 720,
    desktop: true,
  },
  experience: {
    name: "experience",
    href: "/experience",
    path: "~/experience",
    title: "work",
    icon: "experience",
    width: 920,
    height: 720,
    desktop: true,
  },
  projects: {
    name: "projects",
    href: "/projects",
    path: "~/projects",
    title: "builds",
    icon: "projects",
    width: 920,
    height: 700,
    desktop: true,
  },
  skills: {
    name: "skills",
    href: "/skills",
    path: "~/skills",
    title: "stack",
    icon: "skills",
    width: 860,
    height: 680,
    desktop: true,
  },
  blog: {
    name: "blog",
    href: "/blog",
    path: "~/blog",
    title: "logs",
    icon: "blog",
    width: 800,
    height: 650,
    desktop: true,
  },
  dev: {
    name: "dev",
    href: "/dev",
    path: "~/dev",
    title: "root",
    icon: "dev",
    width: 920,
    height: 720,
    requiresDev: true,
    desktop: true,
  },
};

export const workspaceApps = (
  Object.entries(appDetails) as Array<
    [Exclude<StaticAppId, "not-found">, Omit<WorkspaceApp, "id">]
  >
).map(([id, details]) => ({ id, ...details }));

export const desktopApps = workspaceApps.filter((app) => app.desktop);

const routeIds = new Map(
  workspaceApps.map((app) => [app.href, app.id] as const),
);

export function getWorkspaceApp(id: AppId): WorkspaceApp | null {
  if (id.startsWith("blog:")) {
    const slug = id.slice("blog:".length);
    const post = getPostBySlug(slug);

    if (!post) return null;

    return {
      id,
      name: post.title,
      href: `/blog/${post.slug}`,
      path: `~/blog/${post.slug}`,
      title: post.published ? "log" : "draft",
      icon: "post",
      width: 800,
      height: 680,
    };
  }

  if (id === "not-found") {
    return {
      id,
      name: "not found",
      href: "/404",
      path: "~/404",
      title: "not found",
      icon: "not-found",
      width: 680,
      height: 520,
    };
  }

  return workspaceApps.find((app) => app.id === id) ?? null;
}

export function appIdFromPathname(pathname: string): AppId | null {
  if (pathname === "/desktop") return null;

  const staticId = routeIds.get(pathname);
  if (staticId) return staticId;

  if (pathname.startsWith("/blog/")) {
    const slug = pathname.slice("/blog/".length);
    return getPostBySlug(slug) ? `blog:${slug}` : "not-found";
  }

  return "not-found";
}

export function appIdFromHref(href: string): AppId | null {
  const pathname = href.split(/[?#]/, 1)[0] || "/";
  return appIdFromPathname(pathname);
}

export function isAppId(value: unknown): value is AppId {
  return typeof value === "string" && getWorkspaceApp(value as AppId) !== null;
}
