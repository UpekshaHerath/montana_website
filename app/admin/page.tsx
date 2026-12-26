import Link from "next/link";
import { DeleteButton } from "@/components/admin/forms";
import AdminPage from "@/components/admin/AdminPage";
import { adminSite, photoUrl } from "@/lib/supabase";
import { deleteTeacher, moveTeacher } from "./actions";

async function TeachersContent() {
  const { teachers, streams } = await adminSite();
  const names = new Map(streams.flatMap((s) => s.subjects.map((x) => [x.id, x.name])));
  return (
    <>
      <div className="title"><h1>Teachers</h1><Link className="btn" href="/admin/teacher/new">Add a teacher</Link></div>
      {!teachers.length && <p>No teachers yet. Add the first one and they appear under their subject on the site.</p>}
      <ul className="teacher-list">
        {teachers.map((t, i) => (
          <li key={t.id}>
            {/* eslint-disable-next-line @next/next/no-img-element -- already resized on upload */}
            {t.photo ? <img src={photoUrl(t.photo)} alt="" /> : <span className="blank" />}
            <div className="who">
              <strong>{t.name}</strong>
              <span>{t.subjects.map((id) => names.get(id)).filter(Boolean).join(", ") || "Not shown: their subject is in no stream"}</span>
              <span>{t.degree}</span>
            </div>
            <div className="tools">
              <form action={moveTeacher.bind(null, t.id, true)}><button className="small" disabled={i === 0} aria-label={`Move ${t.name} up`}>↑</button></form>
              <form action={moveTeacher.bind(null, t.id, false)}><button className="small" disabled={i === teachers.length - 1} aria-label={`Move ${t.name} down`}>↓</button></form>
              <Link className="small" href={`/admin/teacher/${t.id}`}>Edit</Link>
              <DeleteButton name={t.name} action={deleteTeacher.bind(null, t.id)} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Teachers() {
  return <AdminPage at="/admin"><TeachersContent /></AdminPage>;
}
