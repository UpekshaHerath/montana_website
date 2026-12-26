/**
 * Options for the Supabase login cookies. Only the server reads them (there is no Supabase client in the browser),
 * so they are httpOnly: a script injected into a page could not steal the admin's session.
 */
export const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
