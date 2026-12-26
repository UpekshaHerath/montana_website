import { Suspense } from "react";
import { CircleAlert } from "lucide-react";
import { ActionForm } from "@/components/admin/forms";
import { Field } from "@/components/admin/Field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { connected } from "@/lib/supabase";
import { signIn } from "../actions";

type Props = PageProps<"/admin/login">;

function Note({ children }: { children: React.ReactNode }) {
  return (
    <Alert className="border-amber-300 bg-amber-50 text-amber-950">
      <CircleAlert />
      <AlertDescription className="text-amber-900">{children}</AlertDescription>
    </Alert>
  );
}

async function Denied({ searchParams }: Pick<Props, "searchParams">) {
  const { denied } = await searchParams;
  return denied && <Note>You are signed in, but this login is not an admin. Run supabase/make-admin.sql with its email.</Note>;
}

export default function Login({ searchParams }: Props) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12">
      <div className="grid w-full max-w-sm gap-4">
        <Card>
          <CardHeader className="justify-items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
            <img src="/logo-mark.svg" alt="" width={44} height={45} className="mb-2" />
            <CardTitle className="text-xl">Admin sign in</CardTitle>
            <CardDescription>Montana LearnHub</CardDescription>
          </CardHeader>
          <CardContent>
            <ActionForm action={signIn} submit="Sign in" wide>
              <Field label="Email"><Input name="email" type="email" autoComplete="username" required /></Field>
              <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
            </ActionForm>
          </CardContent>
        </Card>
        {!connected && <Note>Supabase is not connected yet. Follow the setup steps in README.md, then restart the site.</Note>}
        <Suspense><Denied searchParams={searchParams} /></Suspense>
      </div>
    </main>
  );
}
