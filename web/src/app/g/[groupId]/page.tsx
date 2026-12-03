import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, requireUserId } from "@/lib/supabase/server";
import { formatShort } from "@/lib/datetime";
import CopyButton from "@/components/copy-button";
import { FileIcon, SettingsIcon, UploadIcon } from "@/components/icons";

type Props = { params: Promise<{ groupId: string }>; searchParams: Promise<{ view?: string; course?: string; q?: string }> };

const VIEWS = [
  ["latest", "最新順"],
  ["course", "授業別"],
  ["due", "提出期限順"],
] as const;

const isPast = (iso: string | null) => !!iso && new Date(iso).getTime() < Date.now();
// 検索語は、PostgREST の絞り込み式を壊す記号を取り除いて使う
const cleanQuery = (s: string) => s.replace(/[%_,()*\\"'`]/g, " ").trim().slice(0, 50);

export default async function GroupPage({ params, searchParams }: Props) {
  const { groupId } = await params;
  const { view = "latest", course, q: rawQ = "" } = await searchParams;
  const q = cleanQuery(rawQ);
  const supabase = await createClient();

  // 認証の確認とデータの取得は、順番待ちにせず同時に行う(Supabaseは東京にあるので、往復の回数がそのまま待ち時間になる)
  const uid = await requireUserId(supabase);
  let aq = supabase.from("assignments").select("id,title,due_at,course_id,created_at").eq("group_id", groupId);
  if (view === "course" && course) aq = aq.eq("course_id", course);
  if (q) {
    const { data: hit } = await supabase.from("questions").select("assignment_id").eq("group_id", groupId).or(`label.ilike.%${q}%,body.ilike.%${q}%`).limit(200);
    const ids = [...new Set((hit ?? []).map((h) => h.assignment_id))];
    aq = aq.or(ids.length ? `title.ilike.%${q}%,id.in.(${ids.join(",")})` : `title.ilike.%${q}%`);
  }
  aq = view === "due" ? aq.not("due_at", "is", null).order("due_at") : aq.order("created_at", { ascending: false });

  const [{ data: group }, { data: courses }, { data: done }, { data: invite }, { count: memberCount }, { data: assignments }] = await Promise.all([
    supabase.from("groups").select("id,name").eq("id", groupId).single(),
    supabase.from("courses").select("id,name,color").eq("group_id", groupId).eq("archived", false).order("created_at"),
    supabase.from("completions").select("assignment_id").eq("user_id", uid),
    supabase.from("invite_codes").select("code").eq("group_id", groupId).eq("revoked", false).limit(1), // 管理者のみ取得可(RLS)
    supabase.from("group_members").select("user_id", { count: "exact", head: true }).eq("group_id", groupId),
    aq.limit(100),
  ]);
  if (!group) notFound();

  const doneSet = new Set(done?.map((d) => d.assignment_id));
  const courseMap = new Map(courses?.map((c) => [c.id, c]));
  const code = invite?.[0]?.code;

  return (
    <main className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/" className="text-sm text-gray-500 hover:text-indigo-700">← グループ一覧</Link>
          <h1 className="text-2xl font-bold">{group.name}</h1>
          <p className="text-sm text-gray-500">メンバー {memberCount ?? 1}人</p>
        </div>
        <div className="flex gap-2">
          <Link href={`/g/${groupId}/settings`} className="btn"><SettingsIcon size={16} />管理</Link>
          <Link href={`/g/${groupId}/upload`} className="btn-primary"><UploadIcon size={16} />課題をアップロード</Link>
        </div>
      </header>

      {code && (
        <div className="card flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm">
            <p className="font-semibold">友達を招待する</p>
            <p className="text-gray-600">リンクを送るのが簡単です。コードだけ伝えても入れます。</p>
          </div>
          <div className="flex items-center gap-2">
            <code className="rounded-md bg-gray-100 px-3 py-1.5 font-mono text-lg font-bold tracking-widest">{code}</code>
            <CopyButton text={code} label="コードをコピー" />
            <CopyButton text={`/join/${code}`} label="リンクをコピー(おすすめ)" primary />
          </div>
        </div>
      )}

      <form action={`/g/${groupId}`} className="flex gap-2" role="search">
        <input type="hidden" name="view" value={view} />
        {view === "course" && course && <input type="hidden" name="course" value={course} />}
        <input name="q" defaultValue={rawQ} className="input" placeholder="課題名や設問の文言で検索" maxLength={50} aria-label="課題を検索" />
        <button className="btn shrink-0">検索</button>
        {q && <Link href={`/g/${groupId}?view=${view}`} className="btn shrink-0">クリア</Link>}
      </form>

      <nav className="flex gap-2 text-sm" aria-label="表示の切り替え">
        {VIEWS.map(([v, label]) => (
          <Link key={v} href={`/g/${groupId}?view=${v}`} className={`chip ${view === v ? "border-indigo-300 bg-indigo-200 font-semibold text-indigo-900" : "border-gray-300 bg-white hover:border-indigo-400"}`}>{label}</Link>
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
                  <span className="block font-semibold">{a.title}{doneSet.has(a.id) && <span className="ml-2 rounded bg-green-50 px-1.5 py-0.5 text-xs font-medium text-green-700">完了</span>}</span>
                </span>
                {a.due_at && (
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${isPast(a.due_at) ? "bg-gray-100 text-gray-400" : "bg-red-50 text-red-700"}`}>
                    期限 {formatShort(a.due_at)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      {!assignments?.length && (
        <section className="card text-center">
          <FileIcon size={32} className="mx-auto text-gray-400" />
          <p className="mt-2 font-bold">{q ? `「${q}」に合う課題は見つかりませんでした` : view === "due" ? "期限付きの課題はまだありません" : "課題はまだありません"}</p>
          {!q && (
            <>
          <ol className="mx-auto mt-3 max-w-sm list-decimal pl-5 text-left text-sm text-gray-600">
            <li>「課題をアップロード」で PDF か Word を選ぶ</li>
            <li>設問の分け方を確認して公開する</li>
            <li>友達に招待コードを伝える</li>
          </ol>
          <Link href={`/g/${groupId}/upload`} className="btn-primary mt-4">課題をアップロード</Link>
          <p className="mt-3 text-xs"><Link href="/help" className="text-indigo-700 underline">使い方を見る</Link></p>
            </>
          )}
        </section>
      )}
    </main>
  );
}
