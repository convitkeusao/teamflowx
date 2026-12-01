import type { ReactNode } from "react";
import { cn } from "cn";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={cn("rounded-md bg-muted-foreground/15", className)} />;
}

export function LoadingSkeleton({ label, className, children }: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={`motion-safe:animate-pulse ${className ?? ""}`}>
        {children}
      </div>
    </div>
  );
}

export function LoadingRows({ label, rows = 4, compact = false }: {
  label: string;
  rows?: number;
  compact?: boolean;
}) {
  return (
    <LoadingSkeleton label={label} className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className={`flex items-center justify-between gap-3 px-4 ${compact ? "min-h-10" : "min-h-16"}`}>
          <div className="grid w-full max-w-72 gap-2">
            <Skeleton className={`h-3 ${index % 2 ? "w-3/5" : "w-4/5"}`} />
            {!compact && <Skeleton className="h-2.5 w-1/2" />}
          </div>
          <Skeleton className="hidden h-3 w-20 shrink-0 sm:block" />
        </div>
      ))}
    </LoadingSkeleton>
  );
}

export function ProjectCardsLoading() {
  return (
    <LoadingSkeleton label="Đang tải dự án…" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex min-h-36 flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4">
          <div className="grid gap-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-4/5" />
          </div>
          <Skeleton className="h-6 w-20" />
        </div>
      ))}
    </LoadingSkeleton>
  );
}

export function BoardLoading({ list = false }: { list?: boolean }) {
  return (
    <LoadingSkeleton label="Đang tải bảng công việc…">
      <div className="grid gap-2 border-b border-border bg-card px-3 py-2.5 sm:flex sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <Skeleton className="h-8 w-full max-w-72" />
          <Skeleton className="h-8 w-20 shrink-0" />
        </div>
        <Skeleton className="h-8 w-56 max-w-full rounded-lg" />
      </div>
      {list ? (
        <div className="m-3 space-y-3 rounded-md border border-border bg-card p-4">
          {[0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-10 w-full" />)}
        </div>
      ) : (
        <div className="flex gap-3 overflow-hidden px-3 py-4 sm:px-4">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="grid w-[min(18rem,86vw)] shrink-0 gap-3 rounded-xl border border-border bg-card p-3">
              <Skeleton className="h-4 w-28" />
              {Array.from({ length: index === 1 ? 2 : 3 }, (_, row) => (
                <div key={row} className="grid min-h-16 content-center gap-2 rounded-md border border-border bg-muted/30 px-3">
                  <Skeleton className="h-3 w-3/4" />
                  <Skeleton className="h-2.5 w-2/5" />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </LoadingSkeleton>
  );
}
