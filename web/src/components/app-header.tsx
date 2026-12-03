import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

export default async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <header className="sticky top-0 z-20 border-b border-white/60 bg-white/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-sm text-white shadow-md shadow-indigo-300/60">K</span>
          <span className="gradient-text">KadaiHub</span>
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
