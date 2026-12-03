import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import GroupForms from "./group-forms";

export default async function Home() {
  const supabase = await createClient();
  const { data: groups } = await supabase.from("groups").select("id,name").order("created_at");
  const has = !!groups?.length;
  return (
    <main className="flex flex-col gap-6">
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
