import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, PhotoField } from "@/components/admin/forms";
import AdminPage from "@/components/admin/AdminPage";
import { adminSite, photoUrl } from "@/lib/supabase";
import { saveTeacher } from "../../actions";

async function TeacherForm({ params }: PageProps<"/admin/teacher/[id]">) {
  const { id } = await params;
  const { teachers, streams } = await adminSite();
  const t = teachers.find((x) => x.id === id);
  if (!t && id !== "new") notFound();
  const subjects = [...new Map(streams.flatMap((s) => s.subjects.map((x) => [x.id, x.name]))).entries()];
  return (
    <>
      <div className="title"><h1>{t ? `Edit ${t.name}` : "Add a teacher"}</h1><Link href="/admin">Back to teachers</Link></div>
      <ActionForm action={saveTeacher} submit="Save teacher">
        <input type="hidden" name="id" value={t?.id ?? ""} />
        <PhotoField current={t?.photo ? photoUrl(t.photo) : null} />
        <label>Name<input name="name" defaultValue={t?.name} maxLength={80} required /></label>
        <label>Degree and qualifications<input name="degree" defaultValue={t?.degree} maxLength={160} /></label>
        <label>Short introduction<textarea name="bio" defaultValue={t?.bio} maxLength={400} rows={4} /></label>
        <fieldset>
          <legend>Teaches</legend>
          <div className="checks">
            {subjects.map(([sid, name]) => (
              <label key={sid}><input type="checkbox" name="subjects" value={sid} defaultChecked={t?.subjects.includes(sid)} />{name}</label>
            ))}
          </div>
        </fieldset>
      </ActionForm>
    </>
  );
}

export default function EditTeacher(props: PageProps<"/admin/teacher/[id]">) {
  return <AdminPage at="/admin"><TeacherForm {...props} /></AdminPage>;
}
