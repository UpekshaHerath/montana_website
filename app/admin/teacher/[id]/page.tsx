import { Suspense } from "react";
import { notFound } from "next/navigation";
import AdminPage, { BackToTeachers, PageHeader } from "@/components/admin/AdminPage";
import { LoadingRegion, TextSkeleton } from "@/components/admin/skeletons";
import { SubjectPicker, SubjectPickerSkeleton } from "@/components/admin/SubjectPicker";
import { TeacherForm } from "@/components/admin/TeacherForm";
import { pickSubjects } from "@/lib/site";
import { adminSite } from "@/lib/supabase";

type Props = PageProps<"/admin/teacher/[id]">;

async function EditTeacherContent({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const { teachers, streams } = await adminSite();
  const t = teachers.find((x) => x.id === id);
  if (!t) notFound();
  return (
    <>
      <PageHeader title={`Edit ${t.name}`} />
      <TeacherForm teacher={t} picker={<SubjectPicker subjects={pickSubjects(streams)} initial={t.subjects} />} />
    </>
  );
}

function Loading() {
  return (
    <LoadingRegion label="Loading teacher">
      <PageHeader title={<>Edit <TextSkeleton className="w-52" /></>} />
      <TeacherForm teacher="loading" picker={<SubjectPickerSkeleton />} />
    </LoadingRegion>
  );
}

export default function EditTeacher({ params }: Props) {
  return (
    <AdminPage at="/admin">
      <BackToTeachers />
      <Suspense fallback={<Loading />}><EditTeacherContent params={params} /></Suspense>
    </AdminPage>
  );
}
