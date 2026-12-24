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

function logoFill(hex: string) {
  const value = Number.parseInt(hex, 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  if (luminance < 0.2 || luminance > 0.92) {
    return "var(--text)";
  }

  return `#${hex}`;
}

export function SkillLogo({ name }: { name: string }) {
  const className = "h-8 w-8 shrink-0 object-contain";
  const localSrc = localLogos[name];

  if (localSrc) {
    return (
      <img src={localSrc} alt="" className={className} aria-hidden="true" />
    );
  }

  if (name === "SQL") {
    return (
      <Database
        className={`${className} text-[var(--accent)]`}
        aria-hidden="true"
      />
    );
  }

  const icon = simpleIcons[name];
  if (!icon) {
    return (
      <span className="grid h-8 w-8 place-items-center rounded border border-[var(--line)] text-xs text-[var(--accent)]">
        {name.slice(0, 1)}
      </span>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={logoFill(icon.hex)}
      aria-hidden="true"
    >
      <path d={icon.path} />
    </svg>
  );
}
