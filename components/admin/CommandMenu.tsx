"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState } from "react";
import {
  BookOpen, ExternalLink, FileText, LayoutList, LogOut, Plus, Settings2, UserRound, UsersRound,
} from "lucide-react";
import { signOut } from "@/app/admin/actions";
import { Kbd } from "@/components/ui/kbd";
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator, CommandShortcut,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export type SearchIndex = {
  teachers: { id: string; name: string; degree: string; bio: string; photo: string | null; subjects: string[] }[];
  streams: { slug: string; name: string; line: string; subjects: string[] }[];
  subjects: { id: string; name: string; streams: string[]; teachers: number }[];
  fields: { name: string; label: string; section: string; value: string }[];
};

const OPEN = "admin:search";
const FOCUS = "admin:focus";
/** Event the teachers page listens for, to filter by one subject (detail: subject id) without reloading. */
export const SUBJECT_FILTER = "admin:subject-filter";

/** Opens the search from anywhere (buttons, shortcuts). */
export const openSearch = () => window.dispatchEvent(new Event(OPEN));

/** Asks the page to scroll to, highlight and focus an element (by id or form field name) once it has rendered. */
export const focusTarget = (target: string) => window.dispatchEvent(new CustomEvent(FOCUS, { detail: target }));

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/** Button that opens the search, showing the shortcut. */
export function SearchTrigger({ className, compact }: { className?: string; compact?: boolean }) {
  const [mac, setMac] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- platform is only known in the browser
  useEffect(() => setMac(isMac()), []);
  return (
    <button
      type="button"
      onClick={openSearch}
      className={cn(
        "flex h-9 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground shadow-xs transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
      aria-label="Search everything"
    >
      <svg viewBox="0 0 24 24" className="size-4 flex-none" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
      </svg>
      {!compact && <span className="flex-1 text-left">Search…</span>}
      <span className={cn("items-center gap-0.5", compact ? "hidden sm:flex" : "flex")}>
        <Kbd>{mac ? "⌘" : "Ctrl"}</Kbd><Kbd>K</Kbd>
      </span>
    </button>
  );
}

/** Scrolls to and focuses the element named by a focus request or by the address's #hash, waiting for it to stream in. */
export function FocusTarget() {
  useEffect(() => {
    let stop: (() => void) | undefined;
    const go = (target: string) => {
      stop?.();
      if (!target) return;
      const find = () =>
        document.getElementById(target) ?? document.querySelector<HTMLElement>(`[name="${CSS.escape(target)}"]`);
      const show = (el: HTMLElement) => {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el.matches("input, textarea, select")) el.focus({ preventScroll: true });
        const box = el.closest<HTMLElement>("[data-slot=card], label") ?? el;
        box.classList.add("ring-2", "ring-primary/50", "ring-offset-2", "ring-offset-background");
        setTimeout(() => box.classList.remove("ring-2", "ring-primary/50", "ring-offset-2", "ring-offset-background"), 1800);
      };
      const now = find();
      if (now) return show(now);
      const watch = new MutationObserver(() => { const el = find(); if (el) { stop?.(); show(el); } });
      watch.observe(document.body, { childList: true, subtree: true });
      const timer = setTimeout(() => stop?.(), 5000);
      stop = () => { watch.disconnect(); clearTimeout(timer); stop = undefined; };
    };
    const onFocus = (e: Event) => go((e as CustomEvent<string>).detail);
    window.addEventListener(FOCUS, onFocus);
    go(decodeURIComponent(window.location.hash.slice(1)));
    return () => { window.removeEventListener(FOCUS, onFocus); stop?.(); };
  }, []);
  return null;
}

/**
 * Matches on an item's keywords only (never its internal value), needing every typed word somewhere in them.
 * Items whose first keyword (the name) starts with the query rank first.
 */
function score(_value: string, search: string, keywords?: string[]) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const all = (keywords ?? []).join(" ").toLowerCase();
  if (!words.every((w) => all.includes(w))) return 0;
  const name = (keywords?.[0] ?? "").toLowerCase();
  return name.startsWith(search.trim().toLowerCase()) ? 1 : name.includes(words[0]) ? 0.8 : 0.5;
}

function Hint({ children }: { children: React.ReactNode }) {
  return <span className="ml-auto max-w-[45%] truncate pl-3 text-xs text-muted-foreground">{children}</span>;
}

/** Ctrl+K (Cmd+K on a Mac) search across every teacher, stream, subject, site detail and admin action. */
export function CommandMenu({ index }: { index: SearchIndex }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mac, setMac] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- platform is only known in the browser
    setMac(isMac());
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN, onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener(OPEN, onOpen); };
  }, []);

  const go = (href: string, target?: string) => {
    setOpen(false);
    setQuery("");
    router.push(href, { scroll: !target });
    if (target) focusTarget(target);
  };
  const searching = query.trim().length > 0;
  const mod = mac ? "⌘" : "Ctrl+";

  return (
    <CommandDialog
      open={open}
      onOpenChange={(o) => { setOpen(o); if (!o) setQuery(""); }}
      title="Search the admin"
      description="Find a teacher, stream, subject, site detail or action"
      className="top-[12vh] translate-y-0 sm:max-w-xl"
      showCloseButton={false}
      filter={score}
    >
      <CommandInput value={query} onValueChange={setQuery} placeholder="Search teachers, subjects, streams, site details…" />
      <CommandList>
        <CommandEmpty>Nothing found for “{query}”.</CommandEmpty>

        {searching && index.teachers.length > 0 && (
          <CommandGroup heading="Teachers">
            {index.teachers.map((t) => (
              <CommandItem
                key={t.id}
                value={`teacher ${t.id}`}
                keywords={[t.name, t.degree, t.bio, ...t.subjects]}
                onSelect={() => go(`/admin/teacher/${t.id}`)}
              >
                {t.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- already resized on upload
                  <img src={t.photo} alt="" className="size-6 flex-none rounded-full border object-cover object-[50%_20%]" />
                ) : (
                  <span className="grid size-6 flex-none place-content-center rounded-full bg-muted"><UserRound className="size-3.5" /></span>
                )}
                <span className="truncate">{t.name}</span>
                <Hint>{t.subjects.join(", ") || "No subject"}</Hint>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searching && (
          <CommandGroup heading="Subjects">
            {index.subjects.map((s) => (
              <CommandItem key={s.id} value={`subject ${s.id}`} keywords={[s.name, ...s.streams]} onSelect={() => { go(`/admin?subject=${s.id}`); window.dispatchEvent(new CustomEvent(SUBJECT_FILTER, { detail: s.id })); }}>
                <BookOpen />
                <span className="truncate">{s.name}</span>
                <Hint>{s.teachers} {s.teachers === 1 ? "teacher" : "teachers"} · {s.streams.join(", ")}</Hint>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searching && (
          <CommandGroup heading="Streams">
            {index.streams.map((s) => (
              <CommandItem
                key={s.slug}
                value={`stream ${s.slug}`}
                keywords={[s.name, s.line, ...s.subjects]}
                onSelect={() => go(`/admin/streams#stream-${s.slug}`, `stream-${s.slug}`)}
              >
                <LayoutList />
                <span className="truncate">{s.name}</span>
                <Hint>{s.subjects.join(", ")}</Hint>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searching && (
          <CommandGroup heading="Site details">
            {index.fields.map((f) => (
              <CommandItem
                key={f.name}
                value={`field ${f.name}`}
                keywords={[f.label, f.section, f.value, "site details"]}
                onSelect={() => go(`/admin/site#${f.name}`, f.name)}
              >
                <FileText />
                <span className="truncate">{f.section}: {f.label}</span>
                <Hint>{f.value || "Empty"}</Hint>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {searching && <CommandSeparator />}

        <CommandGroup heading="Go to">
          <CommandItem value="page teachers" keywords={["Teachers", "staff", "list", "page"]} onSelect={() => go("/admin")}>
            <UsersRound />Teachers
          </CommandItem>
          <CommandItem value="page streams" keywords={["Streams and subjects", "page"]} onSelect={() => go("/admin/streams")}>
            <LayoutList />Streams and subjects
          </CommandItem>
          <CommandItem value="page site" keywords={["Site details", "about", "director", "contact", "settings", "page"]} onSelect={() => go("/admin/site")}>
            <Settings2 />Site details
          </CommandItem>
        </CommandGroup>

        <CommandGroup heading="Actions">
          <CommandItem value="action add teacher" keywords={["Add a teacher", "new", "create"]} onSelect={() => go("/admin/teacher/new")}>
            <Plus />Add a teacher
          </CommandItem>
          <CommandItem
            value="action view site"
            keywords={["View the public site", "open", "website", "home"]}
            onSelect={() => { setOpen(false); window.open("/", "_blank", "noopener"); }}
          >
            <ExternalLink />View the public site
          </CommandItem>
          <CommandItem
            value="action sign out"
            keywords={["Sign out", "log out", "logout", "exit"]}
            onSelect={() => { setOpen(false); startTransition(() => signOut()); }}
          >
            <LogOut />Sign out
          </CommandItem>
        </CommandGroup>
      </CommandList>
      <div className="flex items-center gap-4 border-t px-3 py-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd>move</span>
        <span className="flex items-center gap-1"><Kbd>Enter</Kbd>open</span>
        <span className="flex items-center gap-1"><Kbd>Esc</Kbd>close</span>
        <CommandShortcut className="tracking-normal">{mod}K</CommandShortcut>
      </div>
    </CommandDialog>
  );
}
