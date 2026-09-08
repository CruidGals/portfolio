import type { Metadata } from "next";
import Link from "next/link";
import { Home } from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { navLinks } from "@/lib/nav";
import { profile } from "@/lib/profile";

export const metadata: Metadata = {
  title: "404",
};

export default function NotFound() {
  return (
    <PageShell path="~/404" title="not found">
      <p className="mb-2 text-xs text-[var(--text-mute)]">
        <span className="text-[var(--accent)]">{profile.prompt}</span>
        :~$ cat /proc/errno
        <span className="blink">_</span>
      </p>
      <p className="mb-3 text-xs uppercase tracking-widest text-[var(--danger)]">
        exit code: 1
      </p>
      <h1 className="glow-text mb-3 text-2xl font-semibold text-[var(--accent)]">
        404 — no such file
      </h1>
      <p className="mb-8 max-w-xl text-sm leading-6 text-[var(--text-dim)]">
        ENOENT: the path you requested is not on this filesystem. try returning
        to home, or pick a known route below.
      </p>

      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2 rounded border border-[var(--line-bright)] px-3 py-2 text-sm text-[var(--accent)] transition-colors hover:border-[var(--accent)]"
      >
        <Home className="h-4 w-4" aria-hidden="true" />
        cd ~
      </Link>

      <ul className="flex flex-wrap gap-3 text-sm text-[var(--text-dim)]">
        {navLinks.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="nav-link underline-offset-4 hover:underline"
            >
              ./{link.label.toLowerCase()}
            </Link>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
