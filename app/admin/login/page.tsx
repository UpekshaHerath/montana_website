import { Suspense } from "react";
import { ActionForm } from "@/components/admin/forms";
import { connected } from "@/lib/supabase";
import { signIn } from "../actions";

type Props = PageProps<"/admin/login">;

async function Denied({ searchParams }: Pick<Props, "searchParams">) {
  const { denied } = await searchParams;
  return denied && <p className="note">You are signed in, but this login is not an admin. Run supabase/make-admin.sql with its email.</p>;
}

export default function Login({ searchParams }: Props) {
  return (
    <main className="login">
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
      <img src="/logo-mark.svg" alt="" width={64} height={66} />
      <h1>Admin sign in</h1>
      {!connected && <p className="note">Supabase is not connected yet. Follow the setup steps in README.md, then restart the site.</p>}
      <Suspense><Denied searchParams={searchParams} /></Suspense>
      <ActionForm action={signIn} submit="Sign in">
        <label>Email<input name="email" type="email" autoComplete="username" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      </ActionForm>
    </main>
  );
}
