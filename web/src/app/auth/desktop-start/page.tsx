"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

// デスクトップ版から開かれた「システムのブラウザ」で動く。Googleなどのログインを始める
export default function DesktopStart() {
  const [err, setErr] = useState("");
  useEffect(() => {
    const provider = new URLSearchParams(location.search).get("provider") ?? "google";
    // コールバックでデスクトップ向けの戻り方に切り替えるための目印(10分で消える)
    document.cookie = "kh_desktop=1; path=/; max-age=600; samesite=lax; secure";
    createClient().auth
      .signInWithOAuth({ provider: provider as "google", options: { redirectTo: `${location.origin}/auth/callback`, queryParams: { prompt: "select_account" } } })
      .then(({ error }) => error && setErr(error.message));
  }, []);
  return (
    <main className="mx-auto mt-24 max-w-sm text-center">
      <p className="text-gray-600">ログイン画面へ移動しています…</p>
      {err && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-600">{err}</p>}
    </main>
  );
}
