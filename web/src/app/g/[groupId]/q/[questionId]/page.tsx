import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Thread from "./thread";

export default async function QuestionPage({ params }: { params: Promise<{ groupId: string; questionId: string }> }) {
  const { groupId, questionId } = await params;
  const supabase = await createClient();
  const { data: q } = await supabase.from("questions").select("id,label,body,status,assignment_id").eq("id", questionId).single();
  if (!q) notFound();
  const uid = (await supabase.auth.getUser()).data.user!.id;
  const { data: posts } = await supabase.from("posts").select("id,author_id,kind,body,created_at").eq("question_id", questionId).order("created_at");
  const ids = [...new Set(posts?.map((p) => p.author_id).filter(Boolean))] as string[];
  const { data: profs } = ids.length ? await supabase.from("profiles").select("id,nickname").in("id", ids) : { data: [] };
  const names = Object.fromEntries((profs ?? []).map((p) => [p.id, p.nickname]));

  return (
    <main className="flex flex-col gap-4">
      <Link href={`/g/${groupId}/a/${q.assignment_id}`} className="text-sm text-gray-500">← 設問一覧</Link>
      <h1 className="text-xl font-bold">{q.label}</h1>
      <p className="whitespace-pre-wrap rounded border bg-white p-3 dark:bg-gray-900">{q.body}</p>
      <Thread aiEnabled={!!process.env.ANTHROPIC_API_KEY && !!process.env.SUPABASE_SERVICE_ROLE_KEY} groupId={groupId} questionId={questionId} userId={uid} names={names} initialPosts={posts ?? []} />
    </main>
  );
}
