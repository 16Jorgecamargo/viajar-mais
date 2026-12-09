import { SkeletonCard } from "@/components/ui/skeleton";

export function SearchPageFallback() {
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-20 sm:px-8 lg:grid-cols-[19.5rem_minmax(0,1fr)]" aria-busy="true">
      <div className="hidden h-[32rem] rounded-card border border-cream-500/70 bg-cream-50 lg:block" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    </div>
  );
}
