"use client";

import { useState } from "react";
import { CircleAlert } from "lucide-react";
import { Highlight, SearchBox, matches, words } from "@/components/admin/search";
import { TextSkeleton } from "@/components/admin/skeletons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import type { PickSubject } from "@/lib/site";
import { cn } from "@/lib/utils";

const option = "items-start rounded-lg border px-3 py-2.5 font-normal leading-snug";
const options = "grid gap-2 @sm:grid-cols-2";

/** Ticks for "Teaches". Hidden ones stay in the form, so filtering never drops a ticked subject. */
export function SubjectPicker({ subjects, initial }: { subjects: PickSubject[]; initial: string[] }) {
  const [picked, setPicked] = useState(() => new Set(initial));
  const [q, setQ] = useState("");
  const terms = words(q);
  const visible = (s: PickSubject) => !terms.length || matches(`${s.name} ${s.streams.join(" ")}`, terms);
  const shown = subjects.filter(visible);
  const toggle = (id: string, on: boolean) => setPicked((old) => { const next = new Set(old); if (on) next.add(id); else next.delete(id); return next; });

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value={q} onChange={setQ} placeholder="Filter subjects or streams" className="min-w-48 flex-1" />
        <Button type="button" variant="outline" size="sm" disabled={!picked.size} onClick={() => setPicked(new Set())}>Clear</Button>
      </div>
      <p className={cn("flex items-center gap-1.5 text-sm", picked.size ? "text-muted-foreground" : "text-amber-700")}>
        {picked.size ? (
          <><strong className="font-medium text-foreground">{picked.size}</strong> of {subjects.length} selected</>
        ) : (
          <><CircleAlert className="size-4" />Choose at least one subject</>
        )}
      </p>
      <fieldset className="@container grid gap-2">
        <legend className="sr-only">Teaches</legend>
        <div className={options}>
          {subjects.map((s) => (
            <Label
              key={s.id}
              className={cn(
                option,
                "cursor-pointer transition-colors hover:bg-accent/60 has-[[data-state=checked]]:border-primary/40 has-[[data-state=checked]]:bg-primary/5",
                !visible(s) && "hidden",
              )}
            >
              <Checkbox name="subjects" value={s.id} checked={picked.has(s.id)} onCheckedChange={(v) => toggle(s.id, v === true)} className="mt-0.5" />
              <span className="grid gap-0.5">
                <span className="font-medium"><Highlight text={s.name} terms={terms} /></span>
                <span className="text-xs text-muted-foreground"><Highlight text={s.streams.join(", ")} terms={terms} /></span>
              </span>
            </Label>
          ))}
        </div>
        {!shown.length && <p className="py-4 text-center text-sm text-muted-foreground">No subjects match “{q}”.</p>}
      </fieldset>
    </div>
  );
}

/** Same layout with the subjects still loading. `empty`: a new teacher, so nothing is ticked yet. */
export function SubjectPickerSkeleton({ empty }: { empty?: boolean }) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value="" onChange={() => {}} placeholder="Filter subjects or streams" className="min-w-48 flex-1" />
        <Button type="button" variant="outline" size="sm" disabled={empty}>Clear</Button>
      </div>
      <p className={cn("flex items-center gap-1.5 text-sm", empty ? "text-amber-700" : "text-muted-foreground")}>
        {empty ? <><CircleAlert className="size-4" />Choose at least one subject</> : <><TextSkeleton className="w-3" /> of <TextSkeleton className="w-4" /> selected</>}
      </p>
      <div className="@container grid gap-2">
        <div className={options}>
          {Array.from({ length: 14 }, (_, i) => (
            <div key={i} className={cn("flex gap-2 text-sm", option)}>
              <Skeleton className="mt-0.5 size-4 shrink-0 rounded-[4px]" />
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="font-medium"><TextSkeleton className={i % 3 ? "w-20" : "w-28"} /></span>
                <span className="text-xs text-muted-foreground">
                  <TextSkeleton className="w-24" />
                  {/* Physics and Chemistry are in two streams, which wraps in narrow columns. */}
                  {(i === 1 || i === 2) && <> <TextSkeleton className="w-24" /></>}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
