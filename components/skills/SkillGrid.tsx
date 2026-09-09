import { SkillCard } from "./SkillCard";

type SkillGridProps = {
  items: readonly string[];
};

export function SkillGrid({ items }: SkillGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((name) => (
        <SkillCard key={name} name={name} />
      ))}
    </div>
  );
}
