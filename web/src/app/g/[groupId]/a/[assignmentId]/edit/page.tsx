import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditForm from "./edit-form";

export default async function EditPage({ params }: { params: Promise<{ groupId: string; assignmentId: string }> }) {
  const { groupId, assignmentId } = await params;
  const supabase = await createClient();
  const { data: a } = await supabase.from("assignments").select("id,title,due_at,course_id,uploaded_by,groups(created_by)").eq("id", assignmentId).single();
  if (!a) notFound();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const g = a.groups as unknown as { created_by: string } | { created_by: string }[] | null;
  const ownerId = Array.isArray(g) ? g[0]?.created_by : g?.created_by;
  if (a.uploaded_by !== uid && ownerId !== uid) redirect(`/g/${groupId}/a/${assignmentId}`);
  const { data: courses } = await supabase.from("courses").select("id,name").eq("group_id", groupId).eq("archived", false).order("created_at");
  return (
    <main className="flex flex-col gap-5">
      <header>
        <Link href={`/g/${groupId}/a/${assignmentId}`} className="text-sm text-gray-500 hover:text-indigo-700">← 課題に戻る</Link>
        <h1 className="gradient-text text-2xl font-black">課題を編集</h1>
      </header>
      <EditForm groupId={groupId} assignmentId={assignmentId} initial={{ title: a.title, dueAt: a.due_at, courseId: a.course_id }} courses={courses ?? []} />
    </main>
  );
}
