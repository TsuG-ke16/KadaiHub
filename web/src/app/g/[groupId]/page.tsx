import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import CopyButton from "@/components/copy-button";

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
  const [{ data: courses }, { data: done }, { data: invite }, { count: memberCount }] = await Promise.all([
    supabase.from("courses").select("id,name,color").eq("group_id", groupId).eq("archived", false).order("created_at"),
    supabase.from("completions").select("assignment_id").eq("user_id", userData.user!.id),
    supabase.from("invite_codes").select("code").eq("group_id", groupId).eq("revoked", false).limit(1), // 管理者のみ取得可(RLS)
    supabase.from("group_members").select("user_id", { count: "exact", head: true }).eq("group_id", groupId),
  ]);

  let q = supabase.from("assignments").select("id,title,due_at,course_id,created_at").eq("group_id", groupId);
  if (view === "course" && course) q = q.eq("course_id", course);
  q = view === "due" ? q.not("due_at", "is", null).order("due_at") : q.order("created_at", { ascending: false });
  const { data: assignments } = await q.limit(100);

  const doneSet = new Set(done?.map((d) => d.assignment_id));
  const courseMap = new Map(courses?.map((c) => [c.id, c]));
  const code = invite?.[0]?.code;

  return (
    <main className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/" className="text-sm text-gray-500 hover:text-indigo-700">← グループ一覧</Link>
          <h1 className="gradient-text text-3xl font-black">{group.name}</h1>
          <p className="text-sm text-gray-500">メンバー {memberCount ?? 1}人</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/g/${groupId}/settings`} className="btn">⚙ 管理</Link>
          <Link href={`/g/${groupId}/upload`} className="btn-primary">＋ 課題をアップロード</Link>
        </div>
      </header>

      {code && (
        <div className="card flex flex-wrap items-center justify-between gap-2 !bg-amber-50 !border-amber-200">
          <div className="text-sm">
            <p className="font-semibold">友達を招待する</p>
            <p className="text-gray-600">このコードを伝えると、同じグループに入れます。</p>
          </div>
          <div className="flex items-center gap-2">
            <code className="rounded-lg bg-white px-3 py-1.5 font-mono text-lg font-bold tracking-widest">{code}</code>
            <CopyButton text={code} />
          </div>
        </div>
      )}

      <nav className="flex gap-2 text-sm" aria-label="表示の切り替え">
        {VIEWS.map(([v, label]) => (
          <Link key={v} href={`/g/${groupId}?view=${v}`} className={`chip ${view === v ? "border-transparent bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-200" : "border-gray-200 bg-white/80 hover:border-indigo-400"}`}>{label}</Link>
        ))}
      </nav>

      {view === "course" && (
        <nav className="flex flex-wrap gap-2 text-sm">
          {courses?.length ? courses.map((c) => (
            <Link key={c.id} href={`/g/${groupId}?view=course&course=${c.id}`} className={`chip bg-white ${course === c.id ? "font-bold ring-2 ring-offset-1" : ""}`} style={{ borderColor: c.color }}>{c.name}</Link>
          )) : <p className="text-gray-500">授業はまだありません。課題をアップロードすると作られます。</p>}
        </nav>
      )}

      <ul className="flex flex-col gap-3">
        {assignments?.map((a) => {
          const c = courseMap.get(a.course_id);
          return (
            <li key={a.id}>
              <Link href={`/g/${groupId}/a/${a.id}`} className="card-link flex items-center justify-between gap-3" style={{ borderLeft: `6px solid ${c?.color ?? "#9ca3af"}` }}>
                <span>
                  <span className="text-xs font-semibold text-gray-500">{c?.name}</span>
                  <span className="block font-semibold">{doneSet.has(a.id) ? "✅ " : ""}{a.title}</span>
                </span>
                {a.due_at && (
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${isPast(a.due_at) ? "bg-gray-100 text-gray-400" : "bg-rose-50 text-rose-600 ring-1 ring-rose-200"}`}>
                    期限 {new Date(a.due_at).toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      {!assignments?.length && (
        <section className="card text-center">
          <div className="text-4xl">📚</div>
          <p className="mt-2 font-bold">{view === "due" ? "期限付きの課題はまだありません" : "課題はまだありません"}</p>
          <ol className="mx-auto mt-3 max-w-sm list-decimal pl-5 text-left text-sm text-gray-600">
            <li>「課題をアップロード」で PDF か Word を選ぶ</li>
            <li>設問の分け方を確認して公開する</li>
            <li>友達に招待コードを伝える</li>
          </ol>
          <Link href={`/g/${groupId}/upload`} className="btn-primary mt-4">課題をアップロード</Link>
          <p className="mt-3 text-xs"><Link href="/help" className="text-indigo-700 underline">使い方を見る</Link></p>
        </section>
      )}
    </main>
  );
}
