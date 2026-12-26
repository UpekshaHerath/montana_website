import { Suspense } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import AdminPage, { PageHeader } from "@/components/admin/AdminPage";
import { LoadingRegion } from "@/components/admin/skeletons";
import { TeacherBrowser, TeacherBrowserSkeleton, type TeacherRow } from "@/components/admin/TeacherBrowser";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { adminSite, photoUrl } from "@/lib/supabase";

async function TeachersContent() {
  const { teachers, streams } = await adminSite();
  const subjects = new Map(streams.flatMap((s) => s.subjects.map((x) => [x.id, x])));
  const rows: TeacherRow[] = teachers.map((t) => ({
    id: t.id,
    name: t.name,
    degree: t.degree,
    bio: t.bio,
    photo: t.photo ? photoUrl(t.photo) : null,
    subjects: t.subjects.flatMap((id) => subjects.get(id) ?? []),
    streams: streams.filter((s) => s.subjects.some((x) => t.subjects.includes(x.id))).map((s) => s.slug),
  }));
  return <TeacherBrowser teachers={rows} streams={streams.map((s) => ({ slug: s.slug, name: s.name, subjects: s.subjects }))} />;
}

export default function Teachers() {
  return (
    <AdminPage at="/admin">
      <PageHeader
        title="Teachers"
        description={<>Shown on the site under each subject they teach. Press <Kbd>/</Kbd> to search.</>}
      >
        <Button asChild><Link href="/admin/teacher/new"><Plus />Add a teacher</Link></Button>
      </PageHeader>
      <Suspense fallback={<LoadingRegion label="Loading teachers"><TeacherBrowserSkeleton /></LoadingRegion>}><TeachersContent /></Suspense>
    </AdminPage>
  );
}
