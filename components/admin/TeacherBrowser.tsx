"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowDown, ArrowUp, EyeOff, ImageOff, LayoutGrid, List, LoaderCircle, Pencil, SearchX, Trash2, UserRound, UsersRound } from "lucide-react";
import { deleteTeacher, moveTeacher } from "@/app/admin/actions";
import { SUBJECT_FILTER } from "@/components/admin/CommandMenu";
import { DeleteButton } from "@/components/admin/forms";
import { Highlight, SearchBox, matches, words } from "@/components/admin/search";
import { TextSkeleton } from "@/components/admin/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type TeacherRow = {
  id: string;
  name: string;
  degree: string;
  bio: string;
  photo: string | null;
  subjects: { id: string; name: string }[];
  streams: string[];
};
export type StreamOption = { slug: string; name: string; subjects: { id: string; name: string }[] };

type Show = "all" | "no-photo" | "hidden";
type View = "grid" | "list";
type Filters = { q: string; stream: string; subject: string; show: Show; view: View };

const blank: Filters = { q: "", stream: "", subject: "", show: "all", view: "grid" };

/** Reads the filters from the address, so they survive going to a teacher and coming back. */
function fromUrl(): Filters {
  const p = new URLSearchParams(window.location.search);
  const show = p.get("show");
  return {
    q: p.get("q") ?? "",
    stream: p.get("stream") ?? "",
    subject: p.get("subject") ?? "",
    show: show === "no-photo" || show === "hidden" ? show : "all",
    view: p.get("view") === "list" ? "list" : "grid",
  };
}

function toUrl(f: Filters) {
  const p = new URLSearchParams();
  (Object.keys(blank) as (keyof Filters)[]).forEach((k) => { if (f[k] !== blank[k]) p.set(k, f[k]); });
  const qs = p.toString();
  window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

function MoveButton({ up, name, disabled }: { up: boolean; name: string; disabled: boolean }) {
  const { pending } = useFormStatus();
  const Icon = pending ? LoaderCircle : up ? ArrowUp : ArrowDown;
  return (
    <Button variant="ghost" size="icon-sm" disabled={disabled || pending} aria-label={`Move ${name} ${up ? "up" : "down"}`}>
      <Icon className={cn(pending && "animate-spin")} />
    </Button>
  );
}

function Tools({ t, index, total, locked }: { t: TeacherRow; index: number; total: number; locked: boolean }) {
  const why = locked ? "Clear the search and filters to change the order" : undefined;
  return (
    <div className="flex items-center gap-0.5">
      <form action={moveTeacher.bind(null, t.id, true)} title={why}>
        <MoveButton up name={t.name} disabled={locked || index === 0} />
      </form>
      <form action={moveTeacher.bind(null, t.id, false)} title={why}>
        <MoveButton up={false} name={t.name} disabled={locked || index === total - 1} />
      </form>
      <Button asChild variant="ghost" size="sm" className="ml-auto">
        <Link href={`/admin/teacher/${t.id}`}><Pencil />Edit</Link>
      </Button>
      <DeleteButton name={t.name} action={deleteTeacher.bind(null, t.id)} />
    </div>
  );
}

function Photo({ t, className }: { t: TeacherRow; className: string }) {
  return t.photo ? (
    // eslint-disable-next-line @next/next/no-img-element -- already resized on upload
    <img src={t.photo} alt="" className={cn("flex-none border object-cover object-[50%_20%]", className)} />
  ) : (
    <span className={cn("grid flex-none place-content-center bg-muted text-muted-foreground", className)} title="No photo">
      <UserRound className="size-5" />
    </span>
  );
}

function Subjects({ t, terms, active }: { t: TeacherRow; terms: string[]; active: string }) {
  if (!t.subjects.length) {
    return <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-900"><EyeOff />Not shown: subject is in no stream</Badge>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {t.subjects.map((s) => (
        <Badge key={s.id} variant={s.id === active ? "default" : "secondary"}><span><Highlight text={s.name} terms={terms} /></span></Badge>
      ))}
    </div>
  );
}

function Stat({ label, value, icon: Icon, pressed, onClick, tone }: {
  label: string; value?: number; icon: React.ComponentType<{ className?: string }>; pressed: boolean; onClick: () => void; tone?: "warn";
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left shadow-xs transition-colors outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
        pressed && "border-primary/50 bg-primary/5 ring-1 ring-primary/30 hover:bg-primary/10",
      )}
    >
      <span className={cn("grid size-9 place-content-center rounded-lg bg-muted text-muted-foreground", tone === "warn" && Boolean(value) && "bg-amber-100 text-amber-800")}>
        <Icon className="size-4" />
      </span>
      <span className="grid">
        <span className="text-xl font-semibold tabular-nums leading-tight">{value ?? <TextSkeleton className="w-7" />}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </span>
    </button>
  );
}

type SetFilters = (patch: Partial<Filters>) => void;

function Stats({ counts, show, set }: { counts?: Record<Show, number>; show: Show; set: SetFilters }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Stat label="All teachers" value={counts?.all} icon={UsersRound} pressed={show === "all"} onClick={() => set({ show: "all" })} />
      <Stat label="Without a photo" value={counts?.["no-photo"]} icon={ImageOff} tone="warn" pressed={show === "no-photo"} onClick={() => set({ show: show === "no-photo" ? "all" : "no-photo" })} />
      <Stat label="Not shown on the site" value={counts?.hidden} icon={EyeOff} tone="warn" pressed={show === "hidden"} onClick={() => set({ show: show === "hidden" ? "all" : "hidden" })} />
    </div>
  );
}

function Toolbar({ f, set, streams }: { f: Filters; set: SetFilters; streams: StreamOption[] }) {
  const subjectOptions = useMemo(() => {
    const list = f.stream ? streams.find((s) => s.slug === f.stream)?.subjects ?? [] : streams.flatMap((s) => s.subjects);
    return [...new Map(list.map((s) => [s.id, s])).values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [f.stream, streams]);
  return (
    <div className="z-20 flex flex-wrap items-center gap-2 rounded-xl border bg-background/95 p-2 shadow-xs backdrop-blur lg:sticky lg:top-3">
      <SearchBox value={f.q} onChange={(q) => set({ q })} placeholder="Search name, degree or subject" className="min-w-52 flex-[2_1_16rem]" />
      <NativeSelect
        aria-label="Stream"
        value={f.stream}
        onChange={(e) => {
          const stream = e.target.value;
          const keep = !stream || streams.find((s) => s.slug === stream)?.subjects.some((x) => x.id === f.subject);
          set({ stream, subject: keep ? f.subject : "" });
        }}
        className="min-w-40 flex-[1_1_10rem]"
      >
        <option value="">All streams</option>
        {streams.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
      </NativeSelect>
      <NativeSelect aria-label="Subject" value={f.subject} onChange={(e) => set({ subject: e.target.value })} className="min-w-40 flex-[1_1_10rem]">
        <option value="">All subjects</option>
        {subjectOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </NativeSelect>
      <div className="flex rounded-md border p-0.5" role="group" aria-label="Layout">
        {([["grid", LayoutGrid, "Cards"], ["list", List, "List"]] as const).map(([v, Icon, label]) => (
          <Button
            key={v}
            type="button"
            variant="ghost"
            size="icon-sm"
            className={cn("size-7", f.view === v && "bg-accent text-foreground")}
            aria-pressed={f.view === v}
            aria-label={label}
            title={label}
            onClick={() => set({ view: v })}
          >
            <Icon />
          </Button>
        ))}
      </div>
    </div>
  );
}

// Shared with the placeholder below, so both always line up.
const countLine = "flex min-h-8 flex-wrap items-center gap-2 text-sm text-muted-foreground";
const cardGrid = "grid gap-3 md:grid-cols-2 2xl:grid-cols-3";
const cardBox = "relative h-full flex-row items-start gap-4 p-4";
const cardPhoto = "h-20 w-16 rounded-lg";
const cardText = "grid min-w-0 flex-1 gap-1.5";

/** Same layout with the teachers still loading. */
export function TeacherBrowserSkeleton() {
  return (
    <div className="grid gap-4">
      <Stats show="all" set={() => {}} />
      <Toolbar f={blank} set={() => {}} streams={[]} />
      <div className={countLine}><span><TextSkeleton className="w-4" /> teachers, in the order shown on the site</span></div>
      <div className={cardGrid}>
        {Array.from({ length: 18 }, (_, i) => (
          <Card key={i} className={cardBox}>
            <Skeleton className={cn("flex-none", cardPhoto)} />
            <div className={cardText}>
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-muted-foreground tabular-nums"><TextSkeleton className="w-2" />.</span>
                <span className="flex-1 font-medium"><TextSkeleton className={i % 2 ? "w-36" : "w-44"} /></span>
              </div>
              <span className="text-sm"><TextSkeleton className="w-52" /></span>
              <Skeleton className="h-5.5 w-20" />
              <div className="mt-1 -ml-2 flex items-center gap-0.5">
                <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0}><ArrowUp /></Button>
                <Button type="button" variant="ghost" size="icon-sm"><ArrowDown /></Button>
                <Button type="button" variant="ghost" size="sm" className="ml-auto"><Pencil />Edit</Button>
                <Button type="button" variant="ghost" size="icon-sm" className="text-muted-foreground"><Trash2 /></Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function TeacherBrowser({ teachers, streams }: { teachers: TeacherRow[]; streams: StreamOption[] }) {
  const [f, setF] = useState<Filters>(blank);
  const [ready, setReady] = useState(false);
  // Filters live in the address bar; read them once the page is in the browser, then keep the address in step.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL after hydration
    setF(fromUrl());
    setReady(true);
  }, []);
  useEffect(() => { if (ready) toUrl(f); }, [f, ready]);
  // The Ctrl+K search can ask for one subject's teachers while this page is already open.
  useEffect(() => {
    const onFilter = (e: Event) => setF((old) => ({ ...blank, view: old.view, subject: (e as CustomEvent<string>).detail }));
    window.addEventListener(SUBJECT_FILTER, onFilter);
    return () => window.removeEventListener(SUBJECT_FILTER, onFilter);
  }, []);
  const set = (patch: Partial<Filters>) => setF((old) => ({ ...old, ...patch }));

  const terms = useMemo(() => words(f.q), [f.q]);
  const counts = {
    all: teachers.length,
    "no-photo": teachers.filter((t) => !t.photo).length,
    hidden: teachers.filter((t) => !t.subjects.length).length,
  };

  const shown = teachers
    .map((t, index) => ({ t, index }))
    .filter(({ t }) =>
      (!terms.length || matches([t.name, t.degree, t.bio, ...t.subjects.map((s) => s.name)].join(" "), terms)) &&
      (!f.stream || t.streams.includes(f.stream)) &&
      (!f.subject || t.subjects.some((s) => s.id === f.subject)) &&
      (f.show === "all" || (f.show === "no-photo" ? !t.photo : !t.subjects.length)),
    );

  const filtered = Boolean(terms.length || f.stream || f.subject || f.show !== "all");
  const clear = () => set({ q: "", stream: "", subject: "", show: "all" });

  if (!teachers.length) {
    return (
      <Card className="items-center border-dashed px-6 py-16 text-center">
        <UsersRound className="size-8 text-muted-foreground" />
        <div className="grid gap-1">
          <p className="font-medium">No teachers yet</p>
          <p className="text-sm text-muted-foreground">Add the first one and they appear under their subject on the site.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      <Stats counts={counts} show={f.show} set={set} />

      <Toolbar f={f} set={set} streams={streams} />

      <div className={countLine} aria-live="polite">
        <span>
          {filtered ? <>Showing <strong className="text-foreground">{shown.length}</strong> of {teachers.length}</> : <>{teachers.length} {teachers.length === 1 ? "teacher" : "teachers"}, in the order shown on the site</>}
        </span>
        {filtered && (
          <>
            <span aria-hidden>·</span>
            <span>Reordering is off while filtering</span>
            <Button variant="link" size="sm" className="h-auto px-1" onClick={clear}>Clear filters</Button>
          </>
        )}
      </div>

      {!shown.length ? (
        <Card className="items-center border-dashed px-6 py-14 text-center">
          <SearchX className="size-8 text-muted-foreground" />
          <div className="grid gap-1">
            <p className="font-medium">No teachers match</p>
            <p className="text-sm text-muted-foreground">Try another word or remove a filter.</p>
          </div>
          <Button variant="outline" size="sm" onClick={clear}>Clear filters</Button>
        </Card>
      ) : f.view === "grid" ? (
        <ol className={cardGrid}>
          {shown.map(({ t, index }) => (
            <li key={t.id}>
              <Card className={cn(cardBox, "transition-shadow hover:shadow-md")}>
                <Photo t={t} className={cardPhoto} />
                <div className={cardText}>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs text-muted-foreground tabular-nums">{index + 1}.</span>
                    {/* The link's ::after covers the whole card; the tools below sit above it. */}
                    <Link href={`/admin/teacher/${t.id}`} className="flex-1 font-medium outline-none [overflow-wrap:anywhere] after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50">
                      <Highlight text={t.name} terms={terms} />
                    </Link>
                  </div>
                  {t.degree && <span className="line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]"><Highlight text={t.degree} terms={terms} /></span>}
                  <Subjects t={t} terms={terms} active={f.subject} />
                  <div className="relative z-10 -ml-2 mt-1"><Tools t={t} index={index} total={teachers.length} locked={filtered} /></div>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th scope="col" className="w-12 px-4 py-2.5 font-medium">#</th>
                  <th scope="col" className="px-2 py-2.5 font-medium">Teacher</th>
                  <th scope="col" className="px-2 py-2.5 font-medium">Subjects</th>
                  <th scope="col" className="w-64 px-4 py-2.5 font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {shown.map(({ t, index }) => (
                  <tr key={t.id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-2.5 text-muted-foreground tabular-nums">{index + 1}</td>
                    <td className="px-2 py-2.5">
                      <div className="flex items-center gap-3">
                        <Photo t={t} className="size-9 rounded-full" />
                        <div className="grid min-w-0">
                          <Link href={`/admin/teacher/${t.id}`} className="truncate font-medium hover:underline"><Highlight text={t.name} terms={terms} /></Link>
                          {t.degree && <span className="truncate text-xs text-muted-foreground"><Highlight text={t.degree} terms={terms} /></span>}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2.5"><Subjects t={t} terms={terms} active={f.subject} /></td>
                    <td className="px-4 py-2.5"><Tools t={t} index={index} total={teachers.length} locked={filtered} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
