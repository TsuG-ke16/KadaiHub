import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, getClaims } from "@/lib/supabase/server";
import Landing from "@/components/landing";
import GroupForms from "./group-forms";
import DeadlineReminder, { type Upcoming } from "@/components/deadline-reminder";
import { ClockIcon } from "@/components/icons";

const currentTime = () => Date.now();

function remain(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now;
  if (ms < 0) return "期限切れ";
  const h = ms / 3600000;
  return h < 1 ? "あと1時間以内" : h < 24 ? `あと${Math.ceil(h)}時間` : `あと${Math.ceil(h / 24)}日`;
}

export default async function Home() {
  const supabase = await createClient();
  const uid = (await getClaims(supabase))?.id;
  if (!uid) return <Landing />; // ログイン前は、サービスの紹介を見せる

  // 招待リンクから来て、ログインしたばかりなら、参加の確認画面へ戻す
  const pending = (await cookies()).get("kh_join")?.value;
  if (pending && /^[A-Z0-9]{4,20}$/.test(pending)) redirect(`/join/${pending}`);

  // 順番待ちにせず、同時に取得する。期限が近い(7日以内、または直近で過ぎた)未完了の課題も出す
  const now = currentTime();
  const [{ data: groups }, { data: due }, { data: done }, { data: courses }] = await Promise.all([
    supabase.from("groups").select("id,name").order("created_at"),
    supabase.from("assignments").select("id,group_id,title,due_at,course_id")
      .gte("due_at", new Date(now - 24 * 3600000).toISOString()).lte("due_at", new Date(now + 7 * 86400000).toISOString()).order("due_at").limit(30),
    supabase.from("completions").select("assignment_id").eq("user_id", uid),
    supabase.from("courses").select("id,name"),
  ]);
  const has = !!groups?.length;
  const doneSet = new Set(done?.map((d) => d.assignment_id));
  const cname = new Map(courses?.map((c) => [c.id, c.name as string]));
  const upcoming: Upcoming[] = (due ?? []).filter((a) => !doneSet.has(a.id))
    .map((a) => ({ id: a.id, groupId: a.group_id, title: a.title, dueAt: a.due_at!, course: cname.get(a.course_id) ?? "" }));
  return (
    <main className="flex flex-col gap-6">
      {upcoming.length > 0 && (
        <section className="card">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-base font-bold"><ClockIcon className="text-red-600" />期限が近い課題</h2>
            <DeadlineReminder items={upcoming} />
          </div>
          <ul className="divide-y divide-gray-100">
            {upcoming.map((u) => (
              <li key={u.id}>
                <Link href={`/g/${u.groupId}/a/${u.id}`} className="flex items-center justify-between gap-3 py-2 hover:text-indigo-700">
                  <span><span className="block text-xs text-gray-500">{u.course}</span><span className="font-semibold">{u.title}</span></span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${new Date(u.dueAt).getTime() < now ? "bg-gray-100 text-gray-500" : "bg-red-50 text-red-700"}`}>{remain(u.dueAt, now)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {has && (
        <section>
          <h2 className="mb-2 text-base font-bold">参加中のグループ</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {groups!.map((g) => (
              <li key={g.id}>
                <Link href={`/g/${g.id}`} className="card-link flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-indigo-100 font-bold text-indigo-700">{g.name.slice(0, 1)}</span>
                  <span className="flex-1 font-semibold">{g.name}</span>
                  <span className="text-indigo-600">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!has && (
        <section className="card !p-5">
          <h1 className="text-2xl font-bold">はじめに</h1>
          <p className="mt-1 text-sm text-gray-600">KadaiHub は、課題を設問ごとに共有して、教室が違う友達にも質問できるアプリです。まずは、グループを作るか、友達から聞いた招待コードで参加しましょう。</p>
          <p className="mt-2 text-sm"><Link href="/help" className="text-indigo-700 underline">使い方を見る</Link></p>
        </section>
      )}
      <GroupForms />
    </main>
  );
}
