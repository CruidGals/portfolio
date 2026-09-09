"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { Menu, TerminalSquare, X } from "lucide-react";
import { useDevSession } from "@/components/dev/DevSessionProvider";
import { navLinks } from "@/lib/nav";
import { profile } from "@/lib/profile";

export function Navbar() {
  const pathname = usePathname();
  const { unlocked } = useDevSession();
  const [open, setOpen] = useState(false);

  const links = useMemo(() => {
    const items: Array<{ href: string; label: string }> = [...navLinks];
    if (unlocked) {
      items.push({ href: "/dev", label: "dev" });
    }
    return items;
  }, [unlocked]);

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[#07140c]/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="glitch flex items-center gap-2 text-sm font-semibold tracking-wide text-[var(--accent)]"
        >
          <TerminalSquare className="h-5 w-5" />
          <span className="hidden sm:inline">{profile.prompt}:~</span>
          <span className="sm:hidden">kc</span>
          <span className="blink text-[var(--accent)]">_</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm md:flex">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                data-active={active}
                className="nav-link"
              >
                {active ? ">" : ""} {link.label.toLowerCase()}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          className="rounded border border-[var(--line)] p-2 text-[var(--accent)] md:hidden"
          onClick={() => setOpen((value) => !value)}
          aria-label="Toggle navigation"
        >
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {open ? (
        <nav className="grid gap-1 border-t border-[var(--line)] px-4 py-3 md:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="nav-link py-2"
              onClick={() => setOpen(false)}
            >
              ./{link.label.toLowerCase()}
            </Link>
          ))}
        </nav>
      ) : null}
    </header>
  );
}
