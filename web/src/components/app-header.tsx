import Link from "next/link";
import { createClient, getClaims } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";
import Logo from "./logo";

export default async function AppHeader() {
  const supabase = await createClient();
  const user = await getClaims(supabase);
  const nickname = user ? (await supabase.from("profiles").select("nickname").eq("id", user.id).maybeSingle()).data?.nickname ?? user.email ?? "" : "";
  return (
    <header className="glass-header sticky top-2 z-30 mx-2 mt-2 w-auto rounded-2xl sm:mx-auto sm:w-full sm:max-w-4xl">
      <div className="flex items-center justify-between px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Logo size={30} />
          <span className="text-gray-900">KadaiHub</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/help" className="text-gray-600 hover:text-indigo-700">使い方</Link>
          {!user && <Link href="/login" className="text-gray-600 hover:text-indigo-700">ログイン</Link>}
          {user && (
            <Link href="/settings" className="flex items-center gap-2 text-gray-700 hover:text-indigo-700" aria-label={`${nickname} の設定`}>
              <span aria-hidden className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-b from-indigo-200 to-indigo-300 text-xs font-bold text-indigo-900">{nickname.slice(0, 1).toUpperCase()}</span>
              <span className="hidden max-w-32 truncate sm:inline">{nickname}</span>
            </Link>
          )}
          {user && <LogoutButton />}
        </nav>
      </div>
    </header>
  );
}
