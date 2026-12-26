import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink, LayoutList, LogOut, Settings2, UsersRound } from "lucide-react";
import { signOut } from "@/app/admin/actions";
import { CommandMenu, FocusTarget, SearchTrigger, type SearchIndex } from "@/components/admin/CommandMenu";
import { adminSite, photoUrl } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const tabs = [
  ["/admin", "Teachers", UsersRound],
  ["/admin/streams", "Streams and subjects", LayoutList],
  ["/admin/site", "Site details", Settings2],
] as const;

type Tab = (typeof tabs)[number][0];

function Brand() {
  return (
    <Link href="/admin" className="flex items-center gap-2.5 font-semibold">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
      <img src="/logo-mark.svg" alt="" width={28} height={29} />
      <span>Montana</span>
      <span className="rounded-md border px-1.5 py-0.5 text-xs font-medium text-muted-foreground">Admin</span>
    </Link>
  );
}

function Links({ at, vertical }: { at: Tab; vertical?: boolean }) {
  return (
    <nav aria-label="Admin" className={cn("flex gap-1", vertical ? "flex-col" : "overflow-x-auto")}>
      {tabs.map(([href, label, Icon]) => (
        <Link
          key={href}
          href={href}
          aria-current={at === href ? "page" : undefined}
          className={cn(
            "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
            "aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground",
          )}
        >
          <Icon className="size-4" />
          {label}
        </Link>
      ))}
    </nav>
  );
}

function Actions({ vertical }: { vertical?: boolean }) {
  const cls = cn(vertical && "w-full justify-start text-muted-foreground");
  return (
    <div className={cn("flex gap-1", vertical && "flex-col")}>
      <Button asChild variant="ghost" size="sm" className={cls}>
        <a href="/" target="_blank" rel="noopener"><ExternalLink />View site</a>
      </Button>
      <form action={signOut}>
        <Button variant="ghost" size="sm" className={cls}><LogOut />Sign out</Button>
      </form>
    </div>
  );
}

const fields: [keyof Awaited<ReturnType<typeof adminSite>>["settings"] | "photo", string, string][] = [
  ["about_heading", "Heading", "About us"],
  ["about_body", "About the institute", "About us"],
  ["vision", "Vision", "About us"],
  ["mission", "Mission", "About us"],
  ["photo", "Photo", "Director"],
  ["director_name", "Name", "Director"],
  ["director_role", "Role", "Director"],
  ["director_message", "Message", "Director"],
  ["phone", "Phone", "Contact"],
  ["whatsapp", "WhatsApp number", "Contact"],
  ["email", "Email", "Contact"],
  ["address", "Address", "Contact"],
];

/** Loads everything the Ctrl+K search covers. Shares the page's own data request (adminSite is cached per request). */
async function Search() {
  const { teachers, streams, settings } = await adminSite();
  const names = new Map(streams.flatMap((s) => s.subjects.map((x) => [x.id, x.name])));
  const subjects = new Map<string, SearchIndex["subjects"][number]>();
  for (const s of streams) for (const x of s.subjects) {
    const item = subjects.get(x.id) ?? { id: x.id, name: x.name, streams: [], teachers: teachers.filter((t) => t.subjects.includes(x.id)).length };
    item.streams.push(s.name);
    subjects.set(x.id, item);
  }
  const index: SearchIndex = {
    teachers: teachers.map((t) => ({
      id: t.id, name: t.name, degree: t.degree, bio: t.bio,
      photo: t.photo ? photoUrl(t.photo) : null,
      subjects: t.subjects.flatMap((id) => names.get(id) ?? []),
    })),
    streams: streams.map((s) => ({ slug: s.slug, name: s.name, line: s.line, subjects: s.subjects.map((x) => x.name) })),
    subjects: [...subjects.values()].sort((a, b) => a.name.localeCompare(b.name)),
    fields: fields.map(([name, label, section]) => ({
      name, label, section,
      value: name === "photo" ? (settings.director_photo ? "Photo set" : "") : String(settings[name] ?? ""),
    })),
  };
  return <CommandMenu index={index} />;
}

/** Title row shared by the admin pages. */
export function PageHeader({ title, description, children }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}

/** Link above the teacher forms. */
export function BackToTeachers() {
  return (
    <Button asChild variant="ghost" size="sm" className="-ml-3 mb-2 text-muted-foreground">
      <Link href="/admin"><ArrowLeft />Back to teachers</Link>
    </Button>
  );
}

/**
 * Sidebar on laptops and desktops, top bar on phones and tablets.
 * Shows at once: each page wraps only the parts that need the database in Suspense, with a placeholder of the same size.
 */
export default function AdminPage({ at, children }: { at: Tab; children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-6 border-r bg-background px-3 py-5 lg:flex">
        <div className="px-3"><Brand /></div>
        <SearchTrigger />
        <Links at={at} vertical />
        <div className="mt-auto border-t pt-3"><Actions vertical /></div>
      </aside>
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <Brand />
          <div className="flex items-center gap-1">
            <SearchTrigger compact className="mr-1" />
            <Actions />
          </div>
        </div>
        <div className="px-2 pb-2 sm:px-4"><Links at={at} /></div>
      </header>
      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 pb-16 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
      <Suspense fallback={null}><Search /></Suspense>
      <FocusTarget />
    </div>
  );
}
