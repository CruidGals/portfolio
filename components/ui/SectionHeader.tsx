type SectionHeaderProps = {
  children: string;
};

export function SectionHeader({ children }: SectionHeaderProps) {
  return <h2 className="section-select mb-5 text-base sm:text-lg">{children}</h2>;
}
