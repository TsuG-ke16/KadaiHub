"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// デスクトップアプリ内の画面。ブラウザから渡されたトークンでログイン状態にする(トークンは #以降で、サーバーには送られない)
export default function DesktopFinish() {
  const router = useRouter();
  const [err, setErr] = useState("");
  useEffect(() => {
    const p = new URLSearchParams(location.hash.slice(1));
    const access_token = p.get("access_token");
    const refresh_token = p.get("refresh_token");
    if (!access_token || !refresh_token) { router.replace("/login"); return; }
    history.replaceState(null, "", location.pathname); // トークンを履歴に残さない
    createClient().auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (error) setErr(error.message);
      else { router.replace("/"); router.refresh(); }
    });
  }, [router]);
  return (
    <main className="mx-auto mt-24 max-w-sm text-center">
      <p className="text-gray-600">ログインしています…</p>
      {err && <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-600">{err}</p>}
    </main>
  );
}
