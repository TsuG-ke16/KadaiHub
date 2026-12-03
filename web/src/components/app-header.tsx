import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

export default async function AppHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold text-indigo-700">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-600 text-sm text-white">K</span>
          KadaiHub
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/help" className="text-gray-600 hover:text-indigo-700">使い方</Link>
          {data.user && <LogoutButton />}
        </nav>
      </div>
    </header>
  );
}
