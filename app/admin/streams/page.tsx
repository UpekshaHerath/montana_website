import { ActionForm, SubjectRows } from "@/components/admin/forms";
import AdminPage from "@/components/admin/AdminPage";
import { adminSite } from "@/lib/supabase";
import { saveStream } from "../actions";

async function StreamsContent() {
  const { streams } = await adminSite();
  return (
    <>
      <div className="title"><h1>Streams and subjects</h1></div>
      <p>To put one subject in two streams, add it to both with the same name. It keeps the same teachers.</p>
      {streams.map((s) => (
        <details key={s.slug}>
          <summary>{s.name}</summary>
          <ActionForm action={saveStream} submit="Save stream">
            <input type="hidden" name="slug" value={s.slug} />
            <label>Stream name<input name="name" defaultValue={s.name} maxLength={40} required /></label>
            <label>Description<input name="line" defaultValue={s.line} maxLength={160} /></label>
            <SubjectRows key={s.subjects.map((x) => x.id + x.name).join()} initial={s.subjects} />
          </ActionForm>
        </details>
      ))}
    </>
  );
}

export default function Streams() {
  return <AdminPage at="/admin/streams"><StreamsContent /></AdminPage>;
}
