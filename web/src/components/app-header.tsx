import Link from "next/link";
import { createClient, getClaims } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";
import Logo from "./logo";

export default async function AppHeader() {
  const supabase = await createClient();
  const user = await getClaims(supabase);
  return (
    <header className="glass sticky top-2 z-30 mx-2 mt-2 rounded-2xl sm:mx-auto sm:max-w-4xl">
      <div className="flex items-center justify-between px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Logo size={30} />
          <span className="text-gray-900">KadaiHub</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/help" className="text-gray-600 hover:text-indigo-700">使い方</Link>
          {!user && <Link href="/login" className="text-gray-600 hover:text-indigo-700">ログイン</Link>}
          {user && <Link href="/settings" className="text-gray-600 hover:text-indigo-700">設定</Link>}
          {user && <LogoutButton />}
        </nav>
      </div>
    </header>
  );
}
