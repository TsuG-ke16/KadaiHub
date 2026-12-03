import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, requireUserId } from "@/lib/supabase/server";
import Thread from "./thread";

export default async function QuestionPage({ params }: { params: Promise<{ groupId: string; questionId: string }> }) {
  const { groupId, questionId } = await params;
  const supabase = await createClient();
  // 順番待ちにせず、同時に取得する
  const uid = await requireUserId(supabase);
  const [{ data: q }, { data: posts }, { data: me }] = await Promise.all([
    supabase.from("questions").select("id,label,body,status,assignment_id").eq("id", questionId).single(),
    supabase.from("posts").select("id,author_id,kind,body,created_at,edited_at").eq("question_id", questionId).order("created_at"),
    supabase.from("group_members").select("role").eq("group_id", groupId).eq("user_id", uid).maybeSingle(),
  ]);
  if (!q) notFound();
  const ids = [...new Set(posts?.map((p) => p.author_id).filter(Boolean))] as string[];
  const { data: profs } = ids.length ? await supabase.from("profiles").select("id,nickname").in("id", ids) : { data: [] };
  const names = Object.fromEntries((profs ?? []).map((p) => [p.id, p.nickname]));

  return (
    <main className="flex flex-col gap-6">
      <Link href={`/g/${groupId}/a/${q.assignment_id}`} className="text-sm text-gray-500 hover:text-indigo-700">← 設問一覧</Link>
      <h1 className="text-2xl font-bold">{q.label}</h1>
      <p className="card whitespace-pre-wrap">{q.body}</p>
      <Thread
        aiEnabled={!!process.env.ANTHROPIC_API_KEY && !!process.env.SUPABASE_SERVICE_ROLE_KEY}
        groupId={groupId} questionId={questionId} userId={uid} canModerate={me?.role === "admin"} status={q.status}
        names={names} initialPosts={posts ?? []}
      />
    </main>
  );
}
