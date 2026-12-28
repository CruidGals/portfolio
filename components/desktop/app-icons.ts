import {
  BriefcaseBusiness,
  Cpu,
  FileQuestion,
  FileText,
  FolderGit2,
  Power,
  ScrollText,
  TerminalSquare,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { WorkspaceIcon } from "@/lib/workspace";

export const appIcons: Record<WorkspaceIcon, LucideIcon> = {
  boot: Power,
  about: UserRound,
  experience: BriefcaseBusiness,
  projects: FolderGit2,
  skills: Cpu,
  blog: ScrollText,
  dev: TerminalSquare,
  post: FileText,
  "not-found": FileQuestion,
};
