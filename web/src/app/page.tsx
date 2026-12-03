import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import GroupForms from "./group-forms";
import DeadlineReminder, { type Upcoming } from "@/components/deadline-reminder";

const currentTime = () => Date.now();

function remain(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now;
  if (ms < 0) return "期限切れ";
  const h = ms / 3600000;
  return h < 1 ? "あと1時間以内" : h < 24 ? `あと${Math.floor(h)}時間` : `あと${Math.floor(h / 24)}日`;
}

export default async function Home() {
  const supabase = await createClient();
  const { data: groups } = await supabase.from("groups").select("id,name").order("created_at");
  const has = !!groups?.length;

  // 期限が近い(7日以内、または直近で過ぎた)未完了の課題
  const { data: userData } = await supabase.auth.getUser();
  const now = currentTime();
  const [{ data: due }, { data: done }, { data: courses }] = await Promise.all([
    supabase.from("assignments").select("id,group_id,title,due_at,course_id")
      .gte("due_at", new Date(now - 24 * 3600000).toISOString()).lte("due_at", new Date(now + 7 * 86400000).toISOString()).order("due_at").limit(30),
    supabase.from("completions").select("assignment_id").eq("user_id", userData.user!.id),
    supabase.from("courses").select("id,name"),
  ]);
  const doneSet = new Set(done?.map((d) => d.assignment_id));
  const cname = new Map(courses?.map((c) => [c.id, c.name as string]));
  const upcoming: Upcoming[] = (due ?? []).filter((a) => !doneSet.has(a.id))
    .map((a) => ({ id: a.id, groupId: a.group_id, title: a.title, dueAt: a.due_at!, course: cname.get(a.course_id) ?? "" }));
  return (
    <main className="flex flex-col gap-6">
      {upcoming.length > 0 && (
        <section className="card !border-rose-100 !bg-gradient-to-br !from-rose-50 !to-white">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold">⏰ 期限が近い課題</h2>
            <DeadlineReminder items={upcoming} />
          </div>
          <ul className="divide-y divide-rose-100">
            {upcoming.map((u) => (
              <li key={u.id}>
                <Link href={`/g/${u.groupId}/a/${u.id}`} className="flex items-center justify-between gap-3 py-2 hover:text-indigo-700">
                  <span><span className="block text-xs text-gray-500">{u.course}</span><span className="font-semibold">{u.title}</span></span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${new Date(u.dueAt).getTime() < now ? "bg-gray-100 text-gray-500" : "bg-rose-100 text-rose-700"}`}>{remain(u.dueAt, now)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {has && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold">参加中のグループ</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {groups!.map((g) => (
              <li key={g.id}>
                <Link href={`/g/${g.id}`} className="card-link flex items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-lg font-black text-white shadow-md shadow-indigo-200">{g.name.slice(0, 1)}</span>
                  <span className="flex-1 font-semibold">{g.name}</span>
                  <span className="text-indigo-600">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!has && (
        <section className="card !border-indigo-100 !bg-gradient-to-br !from-indigo-50 !via-white !to-fuchsia-50 !p-6">
          <h1 className="gradient-text text-2xl font-black">ようこそ 👋</h1>
          <p className="mt-1 text-sm text-gray-600">KadaiHub は、課題を設問ごとに共有して、教室が違う友達にも質問できるアプリです。まずは、グループを作るか、友達から聞いた招待コードで参加しましょう。</p>
          <p className="mt-2 text-sm"><Link href="/help" className="text-indigo-700 underline">使い方を見る</Link></p>
        </section>
      )}
      <GroupForms />
    </main>
  );
}
