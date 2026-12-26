import { Suspense } from "react";
import AdminPage, { BackToTeachers, PageHeader } from "@/components/admin/AdminPage";
import { LoadingRegion } from "@/components/admin/skeletons";
import { SubjectPicker, SubjectPickerSkeleton } from "@/components/admin/SubjectPicker";
import { TeacherForm } from "@/components/admin/TeacherForm";
import { pickSubjects } from "@/lib/site";
import { adminSite } from "@/lib/supabase";

async function Subjects() {
  const { streams } = await adminSite();
  return <SubjectPicker subjects={pickSubjects(streams)} initial={[]} />;
}

/** Only the subject list needs the database, so the rest of the form can be filled in at once. */
export default function NewTeacher() {
  return (
    <AdminPage at="/admin">
      <BackToTeachers />
      <PageHeader title="Add a teacher" />
      <TeacherForm
        teacher={null}
        picker={
          <Suspense fallback={<LoadingRegion label="Loading subjects"><SubjectPickerSkeleton empty /></LoadingRegion>}>
            <Subjects />
          </Suspense>
        }
      />
    </AdminPage>
  );
}
