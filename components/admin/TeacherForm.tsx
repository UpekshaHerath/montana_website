import { ActionForm, CountedTextarea, PhotoField } from "@/components/admin/forms";
import { Field } from "@/components/admin/Field";
import { FormSkeleton, InputSkeleton, PhotoFieldSkeleton, TextareaSkeleton } from "@/components/admin/skeletons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { saveTeacher } from "@/app/admin/actions";
import { photoUrl } from "@/lib/supabase";
import type { Teacher } from "@/lib/site";

/** `teacher` is "loading" while it is fetched, null for a new one. `picker` is the subject list or its placeholder. */
export function TeacherForm({ teacher, picker }: { teacher: Teacher | null | "loading"; picker: React.ReactNode }) {
  const loading = teacher === "loading";
  const t = loading ? null : teacher;
  const fields = (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card className="gap-5">
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent className="@container grid gap-4">
          <div className="grid gap-4 @2xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @2xl:items-start">
            {loading ? <PhotoFieldSkeleton /> : <PhotoField current={t?.photo ? photoUrl(t.photo) : null} />}
            <div className="grid gap-4">
              <Field label="Name">
                {loading ? <InputSkeleton className="w-1/2" /> : <Input name="name" defaultValue={t?.name} maxLength={80} required />}
              </Field>
              <Field label="Degree and qualifications">
                {loading ? <InputSkeleton /> : <Input name="degree" defaultValue={t?.degree} maxLength={160} />}
              </Field>
            </div>
          </div>
          <Field label="Short introduction">
            {loading ? <TextareaSkeleton rows={4} maxLength={400} chars={175} /> : <CountedTextarea name="bio" defaultValue={t?.bio} maxLength={400} rows={4} />}
          </Field>
        </CardContent>
      </Card>
      <Card className="gap-5">
        <CardHeader>
          <CardTitle>Teaches</CardTitle>
          <CardDescription>The teacher appears on the site under each subject ticked here.</CardDescription>
        </CardHeader>
        <CardContent>{picker}</CardContent>
      </Card>
    </div>
  );
  if (loading) return <FormSkeleton submit="Save teacher">{fields}</FormSkeleton>;
  return (
    <ActionForm action={saveTeacher} submit="Save teacher" sticky>
      <input type="hidden" name="id" value={t?.id ?? ""} />
      {fields}
    </ActionForm>
  );
}
