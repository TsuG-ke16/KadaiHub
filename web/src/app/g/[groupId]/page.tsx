import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Props = { params: Promise<{ groupId: string }>; searchParams: Promise<{ view?: string; course?: string }> };

const VIEWS = [
  ["latest", "最新順"],
  ["course", "授業別"],
  ["due", "提出期限順"],
] as const;

const isPast = (iso: string | null) => !!iso && new Date(iso).getTime() < Date.now();

export default async function GroupPage({ params, searchParams }: Props) {
  const { groupId } = await params;
  const { view = "latest", course } = await searchParams;
  const supabase = await createClient();
  const { data: group } = await supabase.from("groups").select("id,name").eq("id", groupId).single();
  if (!group) notFound();

  const { data: userData } = await supabase.auth.getUser();
  const [{ data: courses }, { data: done }, { data: invite }] = await Promise.all([
    supabase.from("courses").select("id,name,color").eq("group_id", groupId).eq("archived", false).order("created_at"),
    supabase.from("completions").select("assignment_id").eq("user_id", userData.user!.id),
    supabase.from("invite_codes").select("code").eq("group_id", groupId).eq("revoked", false).limit(1), // 管理者のみ取得可(RLS)
  ]);

  let q = supabase.from("assignments").select("id,title,due_at,course_id,created_at").eq("group_id", groupId);
  if (view === "course" && course) q = q.eq("course_id", course);
  q = view === "due" ? q.not("due_at", "is", null).order("due_at") : q.order("created_at", { ascending: false });
  const { data: assignments } = await q.limit(100);

  const doneSet = new Set(done?.map((d) => d.assignment_id));
  const courseMap = new Map(courses?.map((c) => [c.id, c]));

  return (
    <main className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <Link href="/" className="text-sm text-gray-500">← グループ一覧</Link>
          <h1 className="text-2xl font-bold">{group.name}</h1>
        </div>
        <Link href={`/g/${groupId}/upload`} className="rounded bg-indigo-600 px-3 py-2 text-white">課題をアップロード</Link>
      </header>

      {invite?.[0] && (
        <p className="rounded bg-yellow-50 p-2 text-sm text-black">招待コード: <code className="font-mono font-bold">{invite[0].code}</code>(友達に伝えてください)</p>
      )}

      <nav className="flex gap-2 text-sm">
        {VIEWS.map(([v, label]) => (
          <Link key={v} href={`/g/${groupId}?view=${v}`} className={`rounded px-3 py-1 ${view === v ? "bg-indigo-600 text-white" : "border"}`}>{label}</Link>
        ))}
      </nav>

      {view === "course" && (
        <nav className="flex flex-wrap gap-2 text-sm">
          {courses?.map((c) => (
            <Link key={c.id} href={`/g/${groupId}?view=course&course=${c.id}`} className={`rounded border px-3 py-1 ${course === c.id ? "font-bold ring-2" : ""}`} style={{ borderColor: c.color }}>{c.name}</Link>
          ))}
        </nav>
      )}

      <ul className="flex flex-col gap-2">
        {assignments?.map((a) => {
          const c = courseMap.get(a.course_id);
          const overdue = isPast(a.due_at);
          return (
            <li key={a.id}>
              <Link href={`/g/${groupId}/a/${a.id}`} className="flex items-center justify-between rounded border bg-white p-3 hover:bg-indigo-50 dark:bg-gray-900" style={{ borderLeft: `4px solid ${c?.color ?? "#999"}` }}>
                <span>
                  <span className="text-xs text-gray-500">{c?.name}</span>
                  <br />
                  {doneSet.has(a.id) ? "✅ " : ""}{a.title}
                </span>
                {a.due_at && (
                  <span className={`text-sm ${overdue ? "text-gray-400" : "text-red-600"}`}>
                    期限 {new Date(a.due_at).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
        {!assignments?.length && <li className="text-sm text-gray-500">課題がまだありません。</li>}
      </ul>
    </main>
  );
}
