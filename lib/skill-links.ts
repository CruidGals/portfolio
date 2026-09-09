import { skills } from "@/lib/profile";

type LinkedSkill =
  | (typeof skills.languages)[number]
  | (typeof skills.technologies)[number];

export const skillLinks = {
  Python: "https://www.python.org/",
  TypeScript: "https://www.typescriptlang.org/",
  JavaScript: "https://developer.mozilla.org/en-US/docs/Web/JavaScript",
  Java: "https://dev.java/",
  "C++": "https://isocpp.org/",
  C: "https://www.open-std.org/jtc1/sc22/wg14/",
  SQL: "https://www.iso.org/standard/76583.html",
  Kotlin: "https://kotlinlang.org/",
  Flutter: "https://flutter.dev/",
  React: "https://react.dev/",
  "Next.js": "https://nextjs.org/",
  "Node.js": "https://nodejs.org/",
  NestJS: "https://nestjs.com/",
  FastAPI: "https://fastapi.tiangolo.com/",
  PyTorch: "https://pytorch.org/",
  AWS: "https://aws.amazon.com/",
  PostgreSQL: "https://www.postgresql.org/",
  Firebase: "https://firebase.google.com/",
  Git: "https://git-scm.com/",
  SQLAlchemy: "https://www.sqlalchemy.org/",
} satisfies Record<LinkedSkill, string>;

export function getSkillLink(name: string) {
  return skillLinks[name as LinkedSkill];
}
