"use client";

import { useState } from "react";
import { Hash, SearchX } from "lucide-react";
import { saveStream } from "@/app/admin/actions";
import { ActionForm, SubjectRows, SubjectRowsSkeleton } from "@/components/admin/forms";
import { Field } from "@/components/admin/Field";
import { Highlight, SearchBox, matches, words } from "@/components/admin/search";
import { InputSkeleton, TextSkeleton } from "@/components/admin/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Stream } from "@/lib/site";
import { cn } from "@/lib/utils";

// Shared with the placeholder below, so both always line up.
const toolbar = "z-20 flex flex-wrap items-center gap-2 rounded-xl border bg-background/95 p-2 shadow-xs backdrop-blur lg:sticky lg:top-3";
const cards = "grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-3";
const names = "grid gap-4 @lg:grid-cols-[2fr_3fr]";

/**
 * Every stream as its own form. Cards that do not match the search are hidden, not removed,
 * so unsaved typing in them survives a search.
 */
export function StreamsBrowser({ streams, teachersPer }: { streams: Stream[]; teachersPer: Record<string, number> }) {
  const [q, setQ] = useState("");
  const terms = words(q);
  const hits = (s: Stream) => (terms.length ? s.subjects.filter((x) => matches(x.name, terms)) : []);
  const visible = (s: Stream) => !terms.length || matches(`${s.name} ${s.line}`, terms) || hits(s).length > 0;
  const count = streams.filter(visible).length;

  return (
    <div className="grid gap-4">
      <div className={toolbar}>
        <SearchBox value={q} onChange={setQ} placeholder="Find a stream or subject" className="min-w-52 flex-[1_1_18rem]" />
        <nav aria-label="Jump to stream" className="flex flex-wrap gap-1">
          {streams.map((s) => (
            <Button key={s.slug} asChild variant="ghost" size="sm" className={cn("text-muted-foreground", !visible(s) && "opacity-40")}>
              <a href={`#stream-${s.slug}`}><Hash className="size-3.5" />{s.name}</a>
            </Button>
          ))}
        </nav>
      </div>

      {terms.length > 0 && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {count ? <>Showing <strong className="text-foreground">{count}</strong> of {streams.length} streams</> : null}
        </p>
      )}

      {!count && (
        <Card className="items-center border-dashed px-6 py-14 text-center">
          <SearchX className="size-8 text-muted-foreground" />
          <p className="font-medium">No stream or subject matches “{q}”</p>
          <Button variant="outline" size="sm" onClick={() => setQ("")}>Clear search</Button>
        </Card>
      )}

      <div className={cards}>
        {streams.map((s) => {
          const found = hits(s);
          return (
            <Card key={s.slug} id={`stream-${s.slug}`} className={cn("scroll-mt-24 gap-4 target:ring-2 target:ring-primary/40", !visible(s) && "hidden")}>
              <CardHeader>
                <CardTitle><Highlight text={s.name} terms={terms} /></CardTitle>
                <CardDescription>
                  {s.subjects.length} {s.subjects.length === 1 ? "subject" : "subjects"} · {teachersPer[s.slug] ?? 0} {teachersPer[s.slug] === 1 ? "teacher" : "teachers"}
                </CardDescription>
                {found.length > 0 && (
                  <CardAction className="flex max-w-48 flex-wrap justify-end gap-1">
                    {found.map((x) => <Badge key={x.id} variant="secondary"><span><Highlight text={x.name} terms={terms} /></span></Badge>)}
                  </CardAction>
                )}
              </CardHeader>
              <CardContent className="@container">
                <ActionForm action={saveStream} submit="Save stream">
                  <input type="hidden" name="slug" value={s.slug} />
                  <div className={names}>
                    <Field label="Stream name"><Input name="name" defaultValue={s.name} maxLength={40} required /></Field>
                    <Field label="Description"><Input name="line" defaultValue={s.line} maxLength={160} /></Field>
                  </div>
                  <SubjectRows key={s.subjects.map((x) => x.id + x.name).join()} initial={s.subjects} />
                </ActionForm>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/** One entry per stream the institute offers: width of its name, and how many subjects it has. */
const placeholders = [["w-27.5", 3], ["w-30", 3], ["w-18", 3], ["w-19", 3], ["w-7", 4]] as const;

/** Same layout with the streams still loading. */
export function StreamsBrowserSkeleton() {
  return (
    <div className="grid gap-4">
      <div className={toolbar}>
        <SearchBox value="" onChange={() => {}} placeholder="Find a stream or subject" className="min-w-52 flex-[1_1_18rem]" />
        <div className="flex flex-wrap gap-1">
          {placeholders.map(([width], i) => (
            <Button key={i} type="button" variant="ghost" size="sm" className="text-muted-foreground"><Hash className="size-3.5" /><TextSkeleton className={width} /></Button>
          ))}
        </div>
      </div>
      <div className={cards}>
        {placeholders.map(([width, subjects], i) => (
          <Card key={i} className="gap-4">
            <CardHeader>
              <CardTitle><TextSkeleton className={width} /></CardTitle>
              <CardDescription><TextSkeleton className="w-2.5" /> subjects · <TextSkeleton className="w-2.5" /> teachers</CardDescription>
            </CardHeader>
            <CardContent className="@container">
              <div className="grid gap-6">
                <div className={names}>
                  <Field label="Stream name"><InputSkeleton /></Field>
                  <Field label="Description"><InputSkeleton className="w-11/12" /></Field>
                </div>
                <SubjectRowsSkeleton count={subjects} />
                <div className="flex flex-wrap items-center gap-3"><Button type="button">Save stream</Button></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
