import type { Metadata } from "next";
import { Terminal } from "@/components/home/Terminal";
import { PageShell } from "@/components/layout/PageShell";
import { profile } from "@/lib/profile";

export const metadata: Metadata = {
  title: "Kyle Chiem — software engineer",
  description: profile.summary,
};

export default function HomePage() {
  return (
    <PageShell path="~/kyle.chiem" title="boot">
      <header className="mb-6 sm:mb-8">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-mute)]">
          {profile.prompt}
          <span aria-hidden="true">{" // "}</span>
          {profile.location}
        </p>
        <h1 className="glow-text mt-2 text-3xl font-semibold tracking-tight text-[var(--accent)] sm:text-5xl">
          {profile.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-dim)] sm:text-base">
          {profile.title} · {profile.headline}
        </p>
      </header>
      <Terminal />
    </PageShell>
  );
}
