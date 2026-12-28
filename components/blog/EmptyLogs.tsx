import { profile } from "@/lib/profile";

export function EmptyLogs() {
  return (
    <div className="rounded-lg border border-[var(--green)] bg-[var(--black)] p-5 text-sm leading-7">
      <p>
        <span className="text-[var(--green)]">{profile.prompt}</span>
        <span className="text-[var(--green)]">:~/blog$</span> ls logs/
      </p>
      <p className="text-[var(--green)]">no logs found. check again later...</p>
    </div>
  );
}
