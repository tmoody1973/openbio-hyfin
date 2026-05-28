import { Skeleton } from '@/components/ui/skeleton';

export function ProfileLinkCardSkeleton() {
  return (
    <div className="flex flex-col rounded-md border border-border bg-background px-4 py-2 transition-transform active:scale-95">
      <span className="font-cal text-lg">
        <Skeleton className="h-6 w-36" />
      </span>

      <span className="mt-2 text-muted-foreground text-sm">
        <Skeleton className="h-4 w-24" />
      </span>

      <div className="mt-4 flex items-center gap-x-4 text-muted-foreground">
        <span className="inline-flex items-center gap-x-2">
          <Skeleton className="h-4 w-4" />
          <span className="text-xs">
            <Skeleton className="h-4 w-12" />
          </span>
        </span>
      </div>
    </div>
  );
}
