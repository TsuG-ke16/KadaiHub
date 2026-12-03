import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, requireUserId } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/datetime";
import DoneToggle from "./done-toggle";
import { PencilIcon } from "@/components/icons";

export default async function AssignmentPage({ params }: { params: Promise<{ groupId: string; assignmentId: string }> }) {
  const { groupId, assignmentId } = await params;
  const supabase = await createClient();
  const [{ data: a }, uid] = await Promise.all([
    supabase.from("assignments").select("id,title,due_at,file_path,uploaded_by,groups(created_by),courses(name,color)").eq("id", assignmentId).single(),
    requireUserId(supabase),
  ]);
  if (!a) notFound();
  const g = a.groups as unknown as { created_by: string } | { created_by: string }[] | null;
  const ownerId = Array.isArray(g) ? g[0]?.created_by : g?.created_by;
  const course = (Array.isArray(a.courses) ? a.courses[0] : a.courses) as { name: string; color: string } | null;
  const canEdit = a.uploaded_by === uid || ownerId === uid;
  const [{ data: qs }, { data: counts }, { data: done }, signed] = await Promise.all([
    supabase.from("questions").select("id,label,body,status").eq("assignment_id", assignmentId).order("sort_order"),
    supabase.from("posts").select("question_id,kind").eq("group_id", groupId),
    supabase.from("completions").select("assignment_id").eq("assignment_id", assignmentId).eq("user_id", uid),
    a.file_path ? supabase.storage.from("assignments").createSignedUrl(a.file_path, 300) : Promise.resolve({ data: null }),
  ]);
  const n = new Map<string, number>();
  counts?.forEach((p) => p.kind !== "ai" && n.set(p.question_id, (n.get(p.question_id) ?? 0) + 1));

  return (
    <main className="flex flex-col gap-6">
      <Link href={`/g/${groupId}`} className="text-sm text-gray-500 hover:text-indigo-700">← 一覧</Link>
      <div>
        {course && <p className="flex items-center gap-1.5 text-sm text-gray-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: course.color }} />{course.name}</p>}
        <h1 className="text-2xl font-bold">{a.title}</h1>
      </div>
      <div className="card flex flex-wrap items-center gap-3 text-sm">
        {a.due_at && <span className="text-red-600">期限 {formatDateTime(a.due_at)}</span>}
        {signed.data && <a className="btn" href={signed.data.signedUrl} target="_blank" rel="noreferrer">元ファイルを開く</a>}
        {canEdit && <Link href={`/g/${groupId}/a/${assignmentId}/edit`} className="btn"><PencilIcon size={16} />編集</Link>}
        <DoneToggle assignmentId={assignmentId} initial={!!done?.length} userId={uid} />
      </div>
      <p className="text-sm text-gray-500">設問を選ぶと、質問や回答を書けます。</p>
      <ol className="flex flex-col gap-3">
        {qs?.map((q) => (
          <li key={q.id}>
            <Link href={`/g/${groupId}/q/${q.id}`} className="card-link">
              <div className="flex justify-between text-sm">
                <b>{q.label}</b>
                <span>{q.status === "solved" ? <span className="text-green-700">解決済み</span> : <span className="text-gray-500">コメント {n.get(q.id) ?? 0}</span>}</span>
              </div>
              <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-gray-600">{q.body}</p>
            </Link>
          </li>
        ))}
      </ol>
    </main>
  );
}
