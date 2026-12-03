import Link from "next/link";
import { createClient, getClaims } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";
import Logo from "./logo";

export default async function AppHeader() {
  const supabase = await createClient();
  const user = await getClaims(supabase);
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <Logo size={30} />
          <span className="text-gray-900">KadaiHub</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/help" className="text-gray-600 hover:text-indigo-700">使い方</Link>
          {!user && <Link href="/login" className="text-gray-600 hover:text-indigo-700">ログイン</Link>}
          {user && <Link href="/settings" className="text-gray-600 hover:text-indigo-700">通知設定</Link>}
          {user && <LogoutButton />}
        </nav>
      </div>
    </header>
  );
}
