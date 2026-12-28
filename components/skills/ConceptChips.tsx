type ConceptChipsProps = {
  concepts: readonly string[];
};

export function ConceptChips({ concepts }: ConceptChipsProps) {
  return (
    <ul className="flex flex-wrap gap-2">
      {concepts.map((concept) => (
        <li
          key={concept}
          className="rounded-full border border-[var(--green)] px-3 py-1.5 text-xs text-[var(--green)]"
        >
          {concept}
        </li>
      ))}
    </ul>
  );
}
