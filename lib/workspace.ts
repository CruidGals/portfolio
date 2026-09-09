import { navLinks } from "@/lib/nav";

export type WorkspaceIcon = "file" | "terminal";

export type WorkspaceFile = {
  id: string;
  name: string;
  href: string;
  icon: WorkspaceIcon;
  requiresDev?: boolean;
};

export const workspaceFiles = [
  { id: "boot", name: "boot", href: "/", icon: "file" },
  ...navLinks.map((link) => {
    const name = link.label.toLowerCase();
    return {
      id: name,
      name,
      href: link.href,
      icon: "file" as const,
    };
  }),
  {
    id: "dev",
    name: "dev",
    href: "/dev",
    icon: "terminal",
    requiresDev: true,
  },
] satisfies WorkspaceFile[];
