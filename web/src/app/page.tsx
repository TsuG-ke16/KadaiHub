import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import GroupForms from "./group-forms";

export default async function Home() {
  const supabase = await createClient();
  const { data: groups } = await supabase.from("groups").select("id,name").order("created_at");
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">KadaiHub</h1>
      <section>
        <h2 className="mb-2 font-semibold">参加中のグループ</h2>
        <ul className="flex flex-col gap-2">
          {groups?.map((g) => (
            <li key={g.id}>
              <Link href={`/g/${g.id}`} className="block rounded border bg-white p-3 hover:bg-indigo-50 dark:bg-gray-900">{g.name}</Link>
            </li>
          ))}
          {!groups?.length && <li className="text-sm text-gray-500">まだグループがありません。作成するか、招待コードで参加してください。</li>}
        </ul>
      </section>
      <GroupForms />
    </main>
  );
}
