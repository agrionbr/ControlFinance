import { Skeleton } from "@/components/ui/skeleton";

export function SmartCardSkeleton() {
  return (
    <div className="rounded-2xl p-4 sm:p-5 bg-card border border-border space-y-3">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="h-8 w-44" />
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-10 rounded-lg" />
        <Skeleton className="h-10 rounded-lg" />
      </div>
      <Skeleton className="h-12 rounded-xl" />
    </div>
  );
}

export function MonthStripSkeleton() {
  return (
    <div className="rounded-2xl bg-card border border-border p-3">
      <Skeleton className="h-3 w-28 mb-2" />
      <div className="flex gap-1.5 overflow-hidden">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-9 rounded-xl shrink-0" />
        ))}
      </div>
    </div>
  );
}

export function TimelineSkeleton() {
  return (
    <div className="space-y-4">
      {[0, 1].map((g) => (
        <div key={g}>
          <Skeleton className="h-3 w-24 mb-2 ml-1" />
          <div className="rounded-2xl bg-card border border-border divide-y divide-border">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3">
                <Skeleton className="w-9 h-9 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-2.5 w-1/3" />
                </div>
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
