# Montana LearnHub

Next.js site with a scroll-driven 3D walk through the institute, plus an admin panel at `/admin`.

    npm install
    npm run dev      # http://localhost:3000

Without Supabase the site shows sample teachers and `/admin` is locked.

## Connect Supabase

1. Create a project at supabase.com. Pick the region nearest to Sri Lanka (Mumbai or Singapore).
2. **SQL Editor > New query**: paste all of `supabase/schema.sql`, press Run. Run it once only.
3. **Authentication > Users > Add user > Create new user**: enter the admin's email and a strong password, tick *Auto Confirm User*.
4. **SQL Editor**: open `supabase/make-admin.sql`, replace `PUT-EMAIL-HERE` with that email, Run. It should answer "admin added".
   Repeat steps 3 and 4 for every person who needs access.
5. **SQL Editor**: paste all of `supabase/hardening.sql`, Run. (Safe to run again at any time.)
6. **Authentication > Sign In / Providers**: turn off *Allow new users to sign up*.
   Under **Authentication > Policies / Passwords** set a minimum length of 12, and turn on leaked-password protection if your plan has it.
7. Copy `.env.example` to `.env.local`. Fill in the Project URL and the **publishable** key from **Project Settings > API Keys**.
   Never use the secret key here.
8. Restart `npm run dev`, open `/admin` and sign in.

## Put it online with Vercel

Deploy settings live in `vercel.json` (server region, install and build commands) and `next.config.ts`
(security headers, upload size). A production build stops with a clear message if the Supabase variables are
missing, or if the secret key was pasted instead of the publishable one.

- **Region**: `vercel.json` runs the server in Mumbai (`bom1`). Put it next to your Supabase project:
  if Supabase is in Singapore, change it to `sin1`.
- **Node.js**: 20.9 or newer (set in `package.json`). Vercel's default 22.x works.
- **Variables**: add both to *Production* and *Preview*.

1. Push this folder to a GitHub repository and import it at vercel.com.
2. Add the same two variables from `.env.local` under **Settings > Environment Variables**, then deploy (redeploy if you added them later).
   From a terminal instead: `npx vercel login`, then `npx vercel` (preview) and `npx vercel --prod`.
3. In Supabase, **Authentication > URL Configuration**: set *Site URL* to the live address (for example `https://montana.vercel.app`).
4. Recommended: in Vercel, **Firewall > Rules**, add a rate limit on `POST` requests to `/admin/login`
   (for example 10 per minute per IP). The app also slows repeated failed logins, but only per server instance.

### Security in place

- `/admin` pages: `proxy.ts` sends anyone not signed in to the login page; every admin page and action checks the admin role
  (`requireAdmin()` in `lib/supabase.ts`); the database checks it again on every write (row level security in `supabase/schema.sql`).
- Login cookies are httpOnly and secure, so page scripts cannot read them. Failed logins are slowed and briefly blocked.
- Security headers for every page (Content Security Policy, no framing, HSTS and more) are set in `next.config.ts`.
  If you add a new outside service (analytics, another map, a font CDN), add its address to the policy there.
- Only the public **publishable** key is used. Never add the Supabase secret key to this project or to Vercel.

## Where things are

- `/admin`: teachers, streams and subjects, About Us, director, contact
- `lib/site.ts`: map link, the "How a unit runs" steps, sample content
- `components/scene/Rig.tsx`: camera path, one key per section
- `components/scene/`: 3D rooms and objects
- `supabase/schema.sql`: database, access rules, starting content
