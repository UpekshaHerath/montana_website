import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/*
 * Placeholders for the admin screens. Only values from the database are drawn as grey bars; titles, labels and
 * buttons stay real. Each piece takes the exact size of what replaces it, so nothing moves when the data arrives.
 */

/** Save bar pinned to the bottom of long forms. Shared by ActionForm and its placeholder. */
export const stickyBar =
  "sticky bottom-4 z-30 flex-row-reverse justify-between rounded-xl border bg-background/95 px-4 py-3 shadow-lg backdrop-blur";

/** Wraps a placeholder: announced to screen readers, and nothing in it can be clicked or focused. */
export function LoadingRegion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div aria-busy="true">
      <p role="status" className="sr-only">{label}</p>
      <div inert>{children}</div>
    </div>
  );
}

/** Stands in for a piece of text. Holds a real (blank) character, so the line keeps the height of the font around it. */
export function TextSkeleton({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-block max-w-full before:absolute before:inset-x-0 before:inset-y-[15%] before:animate-pulse before:rounded-sm before:bg-foreground/10 motion-reduce:before:animate-none",
        className,
      )}
    >
      {"\u00a0"}
    </span>
  );
}

/** Same box as Input, with the value still loading. */
export function InputSkeleton({ className }: { className?: string }) {
  return (
    <div className="flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-background px-3 shadow-xs">
      <Skeleton className={cn("h-3.5 w-2/3 rounded-sm", className)} />
    </div>
  );
}

const filler = "words of the usual length that wrap the way the saved text does ".repeat(4);

/** Same box as CountedTextarea. `chars` is the usual length of the text, so it takes as many lines at any screen width. */
export function TextareaSkeleton({ rows, maxLength, chars }: { rows: number; maxLength: number; chars: number }) {
  return (
    <div className={cn("relative w-full rounded-md border border-input bg-background px-3 pt-2 pb-6 text-base font-normal shadow-xs md:text-sm", rows >= 4 ? "min-h-28" : "min-h-20")}>
      <span aria-hidden className="animate-pulse bg-[linear-gradient(transparent_18%,var(--line)_18%_82%,transparent_82%)] [--line:color-mix(in_oklab,var(--foreground)_10%,transparent)] box-decoration-clone text-transparent motion-reduce:animate-none">
        {filler.slice(0, chars)}
      </span>
      <span className="absolute right-2.5 bottom-1.5 text-xs text-muted-foreground"><TextSkeleton className="w-5" />/{maxLength}</span>
    </div>
  );
}

/** Same layout as PhotoField with a photo in it. */
export function PhotoFieldSkeleton() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Skeleton className="h-32 w-26 flex-none rounded-lg" />
      <div className="grid min-w-0 flex-1 basis-48 gap-2">
        <Label asChild><span>Photo</span></Label>
        <Input type="file" aria-label="Photo" />
        <p className="text-xs text-muted-foreground">A head and shoulders photo works best.</p>
        <Skeleton className="h-8 w-34.5" />
      </div>
    </div>
  );
}

/** Same layout as a sticky ActionForm. Not a form, so Ctrl+S cannot send the empty placeholder. */
export function FormSkeleton({ submit, hideUntilChanged, children }: { submit: string; hideUntilChanged?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid gap-6">
      {children}
      <div className={cn("flex flex-wrap items-center gap-3", stickyBar, hideUntilChanged && "invisible")}>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1 text-xs text-muted-foreground lg:flex"><Kbd>Ctrl</Kbd><Kbd>S</Kbd></span>
          <Button type="button">{submit}</Button>
        </div>
      </div>
    </div>
  );
}
