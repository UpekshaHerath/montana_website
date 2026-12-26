import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag, io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { authCookieOptions } from "./auth-cookies";
import { sampleSite, type Site } from "./site";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const connected = Boolean(url && key);

export const photoUrl = (photo: string) => `${url}/storage/v1/object/public/teachers/${encodeURIComponent(photo)}`;

/** Public content. Cached until an admin saves something (updateTag("site") in app/admin/actions.ts). */
export async function getSite(): Promise<Site> {
  "use cache";
  cacheTag("site");
  cacheLife("hours");
  if (!url || !key) return sampleSite;
  const { data, error } = await createClient(url, key, { auth: { persistSession: false } }).rpc("get_site");
  if (error) throw new Error(`Could not load site content: ${error.message}`);
  return data as Site;
}

/** Supabase client acting as the signed-in visitor. */
export async function userClient() {
  const jar = await cookies();
  await io(); // Supabase checks the clock for session expiry, which must not happen while prefetching.
  return createServerClient(url!, key!, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => jar.set(name, value, options));
        } catch {
          // Pages cannot set cookies; proxy.ts refreshes the session for them.
        }
      },
    },
  });
}

/** Call first in every admin page and action. The database enforces the same rule again on each write. */
export async function requireAdmin() {
  if (!connected) redirect("/admin/login");
  const db = await userClient();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect("/admin/login");
  const { data: admin } = await db.rpc("is_admin");
  if (!admin) redirect("/admin/login?denied=1");
  return db;
}

/** Uncached content for the admin panel. Loaded once per request, however many parts of the page ask. */
export const adminSite = cache(async () => {
  const db = await requireAdmin();
  const { data, error } = await db.rpc("get_site");
  if (error) throw new Error(error.message);
  return data as Site;
});
