import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";

const tabs = [["/admin", "Teachers"], ["/admin/streams", "Streams and subjects"], ["/admin/site", "Site details"]] as const;

type Tab = (typeof tabs)[number][0];

function Nav({ at }: { at: Tab }) {
  return (
    <header className="admin-bar">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
      <img src="/logo-mark.svg" alt="" width={36} height={37} />
      <nav aria-label="Admin">
        {tabs.map(([href, label]) => <Link key={href} href={href} aria-current={at === href ? "page" : undefined}>{label}</Link>)}
      </nav>
      <a href="/" target="_blank" rel="noopener">View site</a>
      <form action={signOut}><button className="link">Sign out</button></form>
    </header>
  );
}

/** Shows the menu at once and streams the page in. Children must load their own data, so the wait stays inside Suspense. */
export default function AdminPage({ at, children }: { at: Tab; children: React.ReactNode }) {
  return (
    <>
      <Nav at={at} />
      <main><Suspense fallback={<p className="wait">Loading</p>}>{children}</Suspense></main>
    </>
  );
}
