import { Terminal } from "@/components/home/Terminal";
import { profile } from "@/lib/profile";

export function BootApp() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="mb-6 shrink-0 sm:mb-8">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--text-mute)]">
          {profile.prompt}
          <span aria-hidden="true">{" // "}</span>
          {profile.location}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[var(--accent)] sm:text-5xl">
          {profile.name}
        </h1>
        <p className="mt-2 text-sm text-[var(--text-dim)] sm:text-base">
          {profile.title} · {profile.headline}
        </p>
      </header>
      <Terminal />
    </div>
  );
}
