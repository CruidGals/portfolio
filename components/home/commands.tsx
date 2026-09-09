import Link from "next/link";
import type { ReactNode } from "react";
import { getPublishedPosts } from "@/lib/blog";
import {
  profile,
  projects,
  skills,
  workExperience,
} from "@/lib/profile";
import {
  parseCommandLine,
  resolveDirectory,
  terminalEntries,
} from "@/lib/terminal";

export const COMMAND_NAMES = [
  "help",
  "whoami",
  "ls",
  "cat",
  "cd",
  "experience",
  "projects",
  "skills",
  "blog",
  "contact",
  "clear",
  "sudo",
] as const;

export type CommandResult =
  | { type: "clear" }
  | { type: "navigate"; href: string }
  | { type: "sudo-prompt" }
  | { type: "output"; node: ReactNode };

const linkClass =
  "text-[var(--accent)] underline decoration-[var(--accent-dim)] underline-offset-4 hover:decoration-[var(--accent)]";

function Dim({ children }: { children: ReactNode }) {
  return <span className="text-[var(--text-mute)]">{children}</span>;
}

function Block({ children }: { children: ReactNode }) {
  return <div className="space-y-1 break-words">{children}</div>;
}

function skillBar(level: number) {
  const filled = Math.round(level / 5);
  return `${"█".repeat(filled)}${"░".repeat(20 - filled)}`;
}

function helpOutput() {
  const rows: Array<[string, string]> = [
    ["help", "list available commands"],
    ["whoami", "identity dump"],
    ["ls", "list home directory"],
    ["cat about.txt", "read the short bio"],
    ["cd <directory>", "enter one of the pages in current dir"],
    ["experience", "work history"],
    ["projects", "selected builds"],
    ["skills", "languages & stack"],
    ["blog", "latest logs"],
    ["contact", "get in touch"],
    ["clear", "wipe the buffer"],
    ["sudo", "you can try"],
  ];

  return (
    <Block>
      <p>
        <Dim>kcsh 0.4.1 — type a command, then enter</Dim>
      </p>
      {rows.map(([cmd, desc]) => (
        <p key={cmd} className="grid grid-cols-[minmax(7.5rem,auto)_1fr] gap-x-4">
          <span className="text-[var(--accent)]">{cmd}</span>
          <Dim>{desc}</Dim>
        </p>
      ))}
    </Block>
  );
}

function whoamiOutput() {
  return (
    <Block>
      <p className="text-[var(--accent)] glow-text">{profile.name}</p>
      <p>
        <Dim>role</Dim> {profile.title}
      </p>
      <p>
        <Dim>status</Dim> {profile.headline}
      </p>
      <p>
        <Dim>loc</Dim> {profile.location}
      </p>
      <p>
        <Dim>handle</Dim> {profile.handle}
      </p>
    </Block>
  );
}

function lsOutput() {
  return (
    <Block>
      <p>
        <Dim>total {terminalEntries.length}</Dim>
      </p>
      {terminalEntries.map((entry) => (
        <p key={entry.name} className="flex flex-wrap gap-x-3">
          <Dim>{entry.mode}</Dim>
          <Dim>{profile.handle}</Dim>
          <span className="text-[var(--accent)]">
            {entry.name}
            {entry.kind === "directory" ? "/" : ""}
          </span>
        </p>
      ))}
    </Block>
  );
}

function catOutput(args: string[]) {
  const target = args[0]?.toLowerCase();

  if (!target) {
    return (
      <p>
        <Dim>usage:</Dim> cat about.txt
      </p>
    );
  }

  if (target === "about.txt") {
    return (
      <Block>
        <p>{profile.summary}</p>
        <p className="pt-2">
          <Dim>see also</Dim>{" "}
          <Link href="/about" className={linkClass}>
            /about
          </Link>
        </p>
      </Block>
    );
  }

  const redirects: Record<string, { href: string; hint: string }> = {
    "experience.md": { href: "/experience", hint: "experience" },
    "experience/": { href: "/experience", hint: "experience" },
    "projects.md": { href: "/projects", hint: "projects" },
    "projects/": { href: "/projects", hint: "projects" },
    "skills.sh": { href: "/skills", hint: "skills" },
    "skills.json": { href: "/skills", hint: "skills" },
    "contact.vcf": { href: "/about", hint: "contact" },
    "blog/": { href: "/blog", hint: "blog" },
  };

  const redirect = redirects[target];
  if (redirect) {
    return (
      <p>
        <Dim>binary file — run</Dim> `{redirect.hint}` <Dim>or open</Dim>{" "}
        <Link href={redirect.href} className={linkClass}>
          {redirect.href}
        </Link>
      </p>
    );
  }

  return (
    <p>
      cat: {args[0]}: <Dim>no such file or directory</Dim>
    </p>
  );
}

function cdOutput(args: string[]): CommandResult {
  const resolution = resolveDirectory(args);

  if (resolution.ok) {
    return { type: "navigate", href: resolution.href };
  }

  if (resolution.reason === "too-many-arguments") {
    return {
      type: "output",
      node: (
        <p>
          cd: <Dim>too many arguments</Dim>
        </p>
      ),
    };
  }

  return {
    type: "output",
    node: (
      <p>
        cd: {resolution.target}:{" "}
        <Dim>
          {resolution.reason === "not-a-directory"
            ? "not a directory"
            : "no such file or directory"}
        </Dim>
      </p>
    ),
  };
}

function experienceOutput() {
  return (
    <Block>
      {workExperience.map((job) => (
        <div key={`${job.company}-${job.dates}`} className="pb-3 last:pb-0">
          <p className="text-[var(--accent)]">{job.company}</p>
          <p>{job.role}</p>
          <p>
            <Dim>
              {job.dates} · {job.location}
            </Dim>
          </p>
          <p>
            <Dim>tags</Dim> {job.tags.join(" · ")}
          </p>
        </div>
      ))}
      <p>
        <Dim>full log →</Dim>{" "}
        <Link href="/experience" className={linkClass}>
          /experience
        </Link>
      </p>
    </Block>
  );
}

function projectsOutput() {
  return (
    <Block>
      {projects.map((project) => (
        <div key={project.name} className="pb-3 last:pb-0">
          <p className="text-[var(--accent)]">{project.name}</p>
          <p>
            <Dim>
              {project.dates} · {project.stack.join(" / ")}
            </Dim>
          </p>
        </div>
      ))}
      <p>
        <Dim>full log →</Dim>{" "}
        <Link href="/projects" className={linkClass}>
          /projects
        </Link>
      </p>
    </Block>
  );
}

function skillsOutput() {
  return (
    <Block>
      <p className="text-[var(--accent)]">languages</p>
      {skills.languages.map((item) => (
        <p
          key={item.name}
          className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-x-2 overflow-x-auto sm:grid-cols-[8.5rem_1fr_auto] sm:gap-x-3"
        >
          <span className="truncate">{item.name}</span>
          <span className="min-w-0 overflow-hidden text-[var(--accent)]">
            {skillBar(item.level)}
          </span>
          <Dim>{item.level}</Dim>
        </p>
      ))}
      <p className="pt-2 text-[var(--accent)]">technologies</p>
      {skills.technologies.map((item) => (
        <p
          key={item.name}
          className="grid grid-cols-[7.5rem_minmax(0,1fr)_auto] items-center gap-x-2 overflow-x-auto sm:grid-cols-[8.5rem_1fr_auto] sm:gap-x-3"
        >
          <span className="truncate">{item.name}</span>
          <span className="text-[var(--accent)]">{skillBar(item.level)}</span>
          <Dim>{item.level}</Dim>
        </p>
      ))}
      <p className="pt-2">
        <Dim>concepts</Dim> {skills.concepts.join(" · ")}
      </p>
      <p>
        <Dim>meters →</Dim>{" "}
        <Link href="/skills" className={linkClass}>
          /skills
        </Link>
      </p>
    </Block>
  );
}

function blogOutput() {
  const posts = getPublishedPosts();

  if (posts.length === 0) {
    return (
      <Block>
        <p>
          <Dim>/var/log/kyle:</Dim> 0 published entries
        </p>
        <p>
          <Dim>filesystem is mounted — inspect</Dim>{" "}
          <Link href="/blog" className={linkClass}>
            /blog
          </Link>
        </p>
      </Block>
    );
  }

  return (
    <Block>
      {posts.map((post) => (
        <p key={post.slug}>
          <Dim>{post.date}</Dim>{" "}
          <Link href={`/blog/${post.slug}`} className={linkClass}>
            {post.title}
          </Link>
        </p>
      ))}
      <p>
        <Dim>index →</Dim>{" "}
        <Link href="/blog" className={linkClass}>
          /blog
        </Link>
      </p>
    </Block>
  );
}

function contactOutput() {
  return (
    <Block>
      <p>
        <Dim>message</Dim>{" "}
        <Link href="/about#contact" className={linkClass}>
          open contact form
        </Link>
      </p>
      <p>
        <Dim>github</Dim>{" "}
        <a
          href={profile.socials.github}
          className={linkClass}
          target="_blank"
          rel="noopener noreferrer"
        >
          {profile.socials.github.replace("https://", "")}
        </a>
      </p>
      <p>
        <Dim>linkedin</Dim>{" "}
        <a
          href={profile.socials.linkedin}
          className={linkClass}
          target="_blank"
          rel="noopener noreferrer"
        >
          {profile.socials.linkedin.replace("https://", "")}
        </a>
      </p>
      <p>
        <Dim>loc</Dim> {profile.location}
      </p>
    </Block>
  );
}

export function sudoDeniedOutput(extra?: string) {
  return (
    <Block>
      <p>
        <Dim>[sudo] password for {profile.prompt}:</Dim> ********
      </p>
      <p className="text-[var(--danger)]">
        permission denied{extra ? `: ${extra}` : ""} — this box already belongs
        to {profile.handle}
      </p>
      <p>
        <Dim>incident logged to /var/log/auth.log</Dim>
      </p>
    </Block>
  );
}

export function sudoGrantedOutput() {
  return (
    <Block>
      <p>
        <Dim>[sudo] password for {profile.prompt}:</Dim> ********
      </p>
      <p className="text-[var(--accent)]">root access granted</p>
      <p>
        <Dim>session attached — opening /dev</Dim>
      </p>
    </Block>
  );
}

export function runCommand(raw: string): CommandResult {
  const parsed = parseCommandLine(raw);

  if (!parsed.ok) {
    return {
      type: "output",
      node: (
        <p>
          kcsh: <Dim>{parsed.error}</Dim>
        </p>
      ),
    };
  }

  const { command: cmd, args } = parsed;

  if (!cmd) {
    return { type: "output", node: null };
  }

  if (cmd === "clear") {
    return { type: "clear" };
  }

  if (cmd === "help" || cmd === "?") {
    return { type: "output", node: helpOutput() };
  }

  if (cmd === "whoami") {
    return { type: "output", node: whoamiOutput() };
  }

  if (cmd === "ls") {
    return { type: "output", node: lsOutput() };
  }

  if (cmd === "cat") {
    return { type: "output", node: catOutput(args) };
  }

  if (cmd === "cd") {
    return cdOutput(args);
  }

  if (cmd === "experience") {
    return { type: "output", node: experienceOutput() };
  }

  if (cmd === "projects") {
    return { type: "output", node: projectsOutput() };
  }

  if (cmd === "skills") {
    return { type: "output", node: skillsOutput() };
  }

  if (cmd === "blog") {
    return { type: "output", node: blogOutput() };
  }

  if (cmd === "contact") {
    return { type: "output", node: contactOutput() };
  }

  if (cmd === "sudo") {
    if (args.length === 0) {
      return { type: "sudo-prompt" };
    }

    return { type: "output", node: sudoDeniedOutput(args.join(" ")) };
  }

  return {
    type: "output",
    node: (
      <p>
        kcsh: {cmd}: <Dim>command not found</Dim>
        <span className="block">
          <Dim>try</Dim> `help`
        </span>
      </p>
    ),
  };
}

export const BOOT_LINES = [
  "initializing kernel ...",
  "loading poison.exe overlay",
  "mounting /home/kyle",
  "decrypting identity tokens",
  "tty1 attached — session open",
] as const;
