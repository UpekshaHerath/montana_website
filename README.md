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
5. **Authentication > Sign In / Providers**: turn off *Allow new users to sign up*.
6. Copy `.env.example` to `.env.local`. Fill in the Project URL and the **publishable** key from **Project Settings > API Keys**.
   Never use the secret key here.
7. Restart `npm run dev`, open `/admin` and sign in.

## Put it online with Vercel

1. Push this folder to a GitHub repository and import it at vercel.com.
2. Add the same two variables from `.env.local` under **Settings > Environment Variables**, then deploy (redeploy if you added them later).

## Where things are

- `/admin`: teachers, streams and subjects, About Us, director, contact
- `lib/site.ts`: map link, the "How a unit runs" steps, sample content
- `components/scene/Rig.tsx`: camera path, one key per section
- `components/scene/`: 3D rooms and objects
- `supabase/schema.sql`: database, access rules, starting content
