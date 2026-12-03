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
          <h2 className="mb-2 font-bold">参加中のグループ</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {groups!.map((g) => (
              <li key={g.id}>
                <Link href={`/g/${g.id}`} className="card-link flex items-center justify-between">
                  <span className="font-semibold">{g.name}</span>
                  <span className="text-indigo-600">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!has && (
        <section className="card bg-gradient-to-br from-indigo-50 to-white">
          <h1 className="text-xl font-extrabold">ようこそ 👋</h1>
          <p className="mt-1 text-sm text-gray-600">KadaiHub は、課題を設問ごとに共有して、教室が違う友達にも質問できるアプリです。まずは、グループを作るか、友達から聞いた招待コードで参加しましょう。</p>
          <p className="mt-2 text-sm"><Link href="/help" className="text-indigo-700 underline">使い方を見る</Link></p>
        </section>
      )}
      <GroupForms />
    </main>
  );
}
