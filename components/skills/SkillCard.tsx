import styles from "./skill-fill.module.css";

type SkillCardProps = {
  name: string;
  level: number;
  delayMs?: number;
};

export function SkillCard({ name, level, delayMs = 0 }: SkillCardProps) {
  return (
    <article className="rounded-lg border border-[var(--line)] bg-[var(--panel-elevated)]/70 px-3 py-3">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-sm text-[var(--text)]">{name}</h3>
        <span className="text-xs tabular-nums text-[var(--accent)]">{level}%</span>
      </div>
      <div
        className="skill-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={level}
        aria-label={`${name} proficiency`}
      >
        <span
          className={styles.fill}
          style={{ width: `${level}%`, animationDelay: `${delayMs}ms` }}
        />
      </div>
    </article>
  );
}
