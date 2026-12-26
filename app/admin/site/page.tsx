import { Suspense } from "react";
import { ActionForm, CountedTextarea, PhotoField } from "@/components/admin/forms";
import AdminPage, { PageHeader } from "@/components/admin/AdminPage";
import { Field } from "@/components/admin/Field";
import { FormSkeleton, InputSkeleton, LoadingRegion, PhotoFieldSkeleton, TextareaSkeleton } from "@/components/admin/skeletons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { Settings } from "@/lib/site";
import { adminSite, photoUrl } from "@/lib/supabase";
import { saveSettings } from "../actions";

type TextSetting = Exclude<keyof Settings, "director_photo">;

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="gap-5">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="@container grid gap-4">{children}</CardContent>
    </Card>
  );
}

/** One layout for both states: without settings, every value is a placeholder. */
function Sections({ s }: { s: Settings | null }) {
  const line = (label: string, name: TextSetting, maxLength: number, props?: { type?: string; required?: boolean }) => (
    <Field label={label}>{s ? <Input name={name} defaultValue={s[name]} maxLength={maxLength} {...props} /> : <InputSkeleton />}</Field>
  );
  const area = (label: string, name: TextSetting, maxLength: number, rows: number, chars: number) => (
    <Field label={label}>
      {s ? <CountedTextarea name={name} defaultValue={s[name]} maxLength={maxLength} rows={rows} /> : <TextareaSkeleton rows={rows} maxLength={maxLength} chars={chars} />}
    </Field>
  );
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
      <Section title="About us">
        {line("Heading", "about_heading", 60, { required: true })}
        {area("About the institute", "about_body", 420, 4, 132)}
        <div className="grid gap-4 @md:grid-cols-2">
          {area("Vision", "vision", 200, 2, 58)}
          {area("Mission", "mission", 200, 2, 91)}
        </div>
      </Section>
      <Section title="Director">
        {s ? <PhotoField key={s.director_photo} current={s.director_photo && photoUrl(s.director_photo)} /> : <PhotoFieldSkeleton />}
        <div className="grid gap-4 @md:grid-cols-2">
          {line("Name", "director_name", 80)}
          {line("Role", "director_role", 80)}
        </div>
        {area("Message", "director_message", 420, 4, 135)}
      </Section>
      <Section title="Contact" description="Leave a box empty to hide it on the site.">
        <div className="grid gap-4 @md:grid-cols-2">
          {line("Phone", "phone", 30, { type: "tel" })}
          {line("WhatsApp number", "whatsapp", 30, { type: "tel" })}
        </div>
        {line("Email", "email", 120, { type: "email" })}
        {line("Address", "address", 160)}
      </Section>
    </div>
  );
}

async function SiteDetailsContent() {
  const { settings } = await adminSite();
  return <ActionForm action={saveSettings} submit="Save changes" sticky hideUntilChanged><Sections s={settings} /></ActionForm>;
}

function Loading() {
  return (
    <LoadingRegion label="Loading site details">
      <FormSkeleton submit="Save changes" hideUntilChanged><Sections s={null} /></FormSkeleton>
    </LoadingRegion>
  );
}

export default function SiteDetails() {
  return (
    <AdminPage at="/admin/site">
      <PageHeader title="Site details" description="Text and contact details shown on the public site. Change anything and a save bar appears." />
      <Suspense fallback={<Loading />}><SiteDetailsContent /></Suspense>
    </AdminPage>
  );
}
