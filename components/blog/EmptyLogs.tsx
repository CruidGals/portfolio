import { profile } from "@/lib/profile";

export function EmptyLogs() {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--bg-forest-deep)]/60 p-5 text-sm leading-7">
      <p>
        <span className="text-[var(--accent)]">{profile.prompt}</span>
        <span className="text-[var(--text-mute)]">:~/blog$</span> ls logs/
      </p>
      <p className="text-[var(--danger)]">no logs found</p>
      <p className="mt-4">
        <span className="text-[var(--accent)]">{profile.prompt}</span>
        <span className="text-[var(--text-mute)]">:~/blog$</span> status
      </p>
      <p className="text-[var(--text-dim)]">
        awaiting write() — drop posts into{" "}
        <code className="text-[var(--accent)]">lib/blog.ts</code>
      </p>
    </div>
  );
}
