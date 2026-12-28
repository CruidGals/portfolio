import { Database } from "lucide-react";
import type { SimpleIcon } from "simple-icons";
import {
  siC,
  siCplusplus,
  siDocker,
  siFastapi,
  siFirebase,
  siFlutter,
  siGit,
  siJavascript,
  siKotlin,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNodedotjs,
  siNumpy,
  siPostgresql,
  siPython,
  siPytorch,
  siReact,
  siRust,
  siSqlalchemy,
  siTypescript,
} from "simple-icons";
import { Pixelated } from "@/components/ui/Pixelated";

const simpleIcons: Record<string, SimpleIcon> = {
  Python: siPython,
  Rust: siRust,
  NumPy: siNumpy,
  Docker: siDocker,
  MySQL: siMysql,
  TypeScript: siTypescript,
  JavaScript: siJavascript,
  "C++": siCplusplus,
  C: siC,
  Kotlin: siKotlin,
  Flutter: siFlutter,
  React: siReact,
  "Next.js": siNextdotjs,
  "Node.js": siNodedotjs,
  NestJS: siNestjs,
  FastAPI: siFastapi,
  PyTorch: siPytorch,
  PostgreSQL: siPostgresql,
  Firebase: siFirebase,
  Git: siGit,
  SQLAlchemy: siSqlalchemy,
};

const localLogos: Record<string, string> = {
  Java: "/skills/java.svg",
  AWS: "/skills/aws.svg",
  Smithy: "/skills/smithy.svg",
};

export function SkillLogo({ name }: { name: string }) {
  const className = "h-8 w-8 shrink-0";
  const localSrc = localLogos[name];

  if (localSrc) {
    return (
      <Pixelated className={className}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={localSrc} alt="" />
      </Pixelated>
    );
  }

  if (name === "SQL") {
    return (
      <Pixelated className={className}>
        <Database />
      </Pixelated>
    );
  }

  const icon = simpleIcons[name];
  if (!icon) {
    return (
      <span className="grid h-8 w-8 place-items-center rounded border border-[var(--green)] text-xs text-[var(--green)]">
        {name.slice(0, 1)}
      </span>
    );
  }

  return (
    <Pixelated className={className}>
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d={icon.path} />
      </svg>
    </Pixelated>
  );
}
