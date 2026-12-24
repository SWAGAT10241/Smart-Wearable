import StatCard from "../StatCard";

export default function QuickStatsGrid({ stats = [] }) {
  return (
    <section
      aria-label="Live vitals and environment"
      className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      {stats.map((card) => (
        <StatCard key={card.label} {...card} />
      ))}
    </section>
  );
}
