import { Suspense } from "react";
import AdminPage, { PageHeader } from "@/components/admin/AdminPage";
import { LoadingRegion } from "@/components/admin/skeletons";
import { StreamsBrowser, StreamsBrowserSkeleton } from "@/components/admin/StreamsBrowser";
import { adminSite } from "@/lib/supabase";

async function StreamsContent() {
  const { streams, teachers } = await adminSite();
  const teachersPer = Object.fromEntries(
    streams.map((s) => [s.slug, teachers.filter((t) => s.subjects.some((x) => t.subjects.includes(x.id))).length]),
  );
  return <StreamsBrowser streams={streams} teachersPer={teachersPer} />;
}

export default function Streams() {
  return (
    <AdminPage at="/admin/streams">
      <PageHeader
        title="Streams and subjects"
        description="To put one subject in two streams, add it to both with the same name. It keeps the same teachers. Each stream saves on its own."
      />
      <Suspense fallback={<LoadingRegion label="Loading streams"><StreamsBrowserSkeleton /></LoadingRegion>}><StreamsContent /></Suspense>
    </AdminPage>
  );
}
