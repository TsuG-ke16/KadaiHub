import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

export default async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-indigo-600 text-sm text-white">K</span>
          <span className="text-gray-900">KadaiHub</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/help" className="text-gray-600 hover:text-indigo-700">使い方</Link>
          {data.user && <Link href="/settings" className="text-gray-600 hover:text-indigo-700">通知設定</Link>}
          {data.user && <LogoutButton />}
        </nav>
      </div>
    </header>
  );
}
