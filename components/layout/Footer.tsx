import { profile } from "@/lib/profile";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 mt-auto border-t border-[var(--line)] px-4 py-6 text-center text-xs text-[var(--text-mute)]">
      <p>
        {profile.handle}
        <span aria-hidden="true">{" // "}</span>
        themed with{" "}
        <span className="text-[var(--accent)]">poison.exe</span> | three.js
        overlay
      </p>
      <p className="mt-1">© {year} {profile.name}. all rights reserved.</p>
    </footer>
  );
}
