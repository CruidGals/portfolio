export type TerminalEntry = {
  name: string;
  kind: "directory" | "file";
  mode: string;
  href?: `/${string}`;
};

export const terminalEntries: TerminalEntry[] = [
  { name: "about.txt", kind: "file", mode: "-rw-r--r--" },
  {
    name: "experience",
    kind: "directory",
    mode: "drwxr-xr-x",
    href: "/experience",
  },
  {
    name: "projects",
    kind: "directory",
    mode: "drwxr-xr-x",
    href: "/projects",
  },
  {
    name: "skills",
    kind: "directory",
    mode: "drwxr-xr-x",
    href: "/skills",
  },
  {
    name: "blog",
    kind: "directory",
    mode: "drwxr-xr-x",
    href: "/blog",
  },
  { name: "contact.vcf", kind: "file", mode: "-rw-r--r--" },
];

export type ParsedCommand =
  | { ok: true; command: string; args: string[] }
  | { ok: false; error: string };

export function parseCommandLine(input: string): ParsedCommand {
  const tokens: string[] = [];
  let token = "";
  let tokenStarted = false;
  let quote: "'" | '"' | null = null;
  let escaping = false;

  for (const character of input.trim()) {
    if (escaping) {
      token += character;
      tokenStarted = true;
      escaping = false;
      continue;
    }

    if (character === "\\" && quote !== "'") {
      escaping = true;
      tokenStarted = true;
      continue;
    }

    if (quote) {
      if (character === quote) {
        quote = null;
      } else {
        token += character;
      }
      continue;
    }

    if (character === "'" || character === '"') {
      quote = character;
      tokenStarted = true;
      continue;
    }

    if (/\s/.test(character)) {
      if (tokenStarted) {
        tokens.push(token);
        token = "";
        tokenStarted = false;
      }
      continue;
    }

    token += character;
    tokenStarted = true;
  }

  if (quote) {
    return { ok: false, error: "unterminated quoted string" };
  }

  if (escaping) {
    return { ok: false, error: "unterminated escape sequence" };
  }

  if (tokenStarted) {
    tokens.push(token);
  }

  const [command = "", ...args] = tokens;
  return { ok: true, command: command.toLowerCase(), args };
}

export type DirectoryResolution =
  | { ok: true; href: string }
  | {
      ok: false;
      reason: "too-many-arguments" | "not-a-directory" | "not-found";
      target?: string;
    };

function normalizePath(target: string) {
  let path = target;

  if (path === "~") {
    path = "/";
  } else if (path.startsWith("~/")) {
    path = path.slice(1);
  } else if (!path.startsWith("/")) {
    path = `/${path}`;
  }

  const segments: string[] = [];
  for (const segment of path.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") {
      segments.pop();
      continue;
    }
    segments.push(segment);
  }

  return `/${segments.join("/")}`;
}

export function resolveDirectory(args: string[]): DirectoryResolution {
  if (args.length > 1) {
    return { ok: false, reason: "too-many-arguments" };
  }

  const target = args[0] ?? "~";
  const path = normalizePath(target);

  if (path === "/") {
    return { ok: true, href: "/" };
  }

  const name = path.slice(1);
  const entry = terminalEntries.find((candidate) => candidate.name === name);

  if (!entry) {
    return { ok: false, reason: "not-found", target };
  }

  if (entry.kind === "file" || !entry.href) {
    return { ok: false, reason: "not-a-directory", target };
  }

  return { ok: true, href: entry.href };
}
