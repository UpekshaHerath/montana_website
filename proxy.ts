import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions } from "@/lib/auth-cookies";

/**
 * Keeps the admin login fresh, and sends visitors who are not signed in straight to the login page,
 * so they never receive any admin screen. This is a first gate only: requireAdmin() checks the admin role
 * on every admin page and action, and the database checks it again on every write.
 */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const login = request.nextUrl.pathname === "/admin/login";
  let response = NextResponse.next({ request });
  if (!url || !key) return login ? response : NextResponse.redirect(new URL("/admin/login", request.url));
  const db = createServerClient(url, key, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data } = await db.auth.getUser();
  if (!data.user && !login) {
    const to = NextResponse.redirect(new URL("/admin/login", request.url));
    response.cookies.getAll().forEach((c) => to.cookies.set(c)); // keep any cleared or refreshed cookies
    return to;
  }
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
