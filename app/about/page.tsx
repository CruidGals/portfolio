import type { Metadata } from "next";
import { Phone } from "lucide-react";
import { EducationCard } from "@/components/about/EducationCard";
import { SocialLinks } from "@/components/about/SocialLinks";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { profile } from "@/lib/profile";

export const metadata: Metadata = {
  title: "about",
  description: profile.summary,
};

export default function AboutPage() {
  return (
    <PageShell path="~/about" title="whoami">
      <div className="space-y-10">
        <section>
          <SectionHeader>whoami</SectionHeader>
          <p className="mb-6 text-sm text-[var(--text-dim)]">
            <span className="text-[var(--accent)]">$</span> cat about.txt
            <span className="blink">_</span>
          </p>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-mute)]">
            {profile.handle} · {profile.title}
          </p>
          <h1 className="glow-text mt-2 text-2xl font-semibold text-[var(--accent)] sm:text-4xl">
            {profile.name}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-dim)]">{profile.headline}</p>
          <p className="mt-5 max-w-3xl text-sm leading-7 text-[var(--text)] sm:text-base sm:leading-8">
            {profile.summary}
          </p>
        </section>

        <section>
          <SectionHeader>education</SectionHeader>
          <EducationCard />
        </section>

        <section>
          <SectionHeader>connect</SectionHeader>
          <SocialLinks />
          <a
            href={`tel:${profile.phone.replace(/[^\d+]/g, "")}`}
            aria-label={`Call ${profile.phone}`}
            className="mt-4 flex w-fit items-center gap-2 text-sm text-[var(--text-mute)] transition-colors hover:text-[var(--accent)]"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            {profile.phone}
          </a>
        </section>
      </div>
    </PageShell>
  );
}
