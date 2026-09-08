import { SkillCard } from "./SkillCard";

type Skill = {
  name: string;
  level: number;
};

type SkillGridProps = {
  items: readonly Skill[];
};

export function SkillGrid({ items }: SkillGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <SkillCard
          key={item.name}
          name={item.name}
          level={item.level}
          delayMs={index * 45}
        />
      ))}
    </div>
  );
}
