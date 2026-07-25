export function FeedSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex items-center gap-3 px-4 pt-4 pb-2">
            <div className="skeleton size-10 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <div className="skeleton h-4 w-32 rounded" />
              <div className="skeleton h-3 w-20 rounded" />
            </div>
          </div>
          <div className="px-4 pb-3 space-y-2">
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-3.5 w-full rounded" />
            <div className="skeleton h-3.5 w-2/3 rounded" />
          </div>
          <div className="skeleton h-56 w-full" />
          <div className="flex items-center gap-2 px-4 py-2 border-t border-border">
            <div className="skeleton h-4 w-16 rounded" />
            <div className="skeleton h-4 w-20 rounded" />
            <div className="skeleton h-4 w-8 rounded" />
            <div className="skeleton h-4 w-16 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
