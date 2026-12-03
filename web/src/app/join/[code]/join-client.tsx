"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function JoinClient({ code, signedIn }: { code: string; signedIn: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // 未ログインの人は、ログインや登録のあとにこの画面へ戻す(どの方法でログインしても、トップで拾う)
  useEffect(() => {
    if (!signedIn && code) document.cookie = `kh_join=${code}; path=/; max-age=3600; samesite=lax; secure`;
  }, [signedIn, code]);

  async function join() {
    setBusy(true); setErr("");
    const { data, error } = await createClient().rpc("join_group", { invite: code });
    if (error) {
      setBusy(false);
      return setErr(error.message.includes("invalid") ? "この招待リンクは正しくないか、期限切れです。" : error.message.includes("too many") ? "試行が多すぎます。10分ほど待ってからやり直してください。" : "参加できませんでした。もう一度お試しください。");
    }
    document.cookie = "kh_join=; path=/; max-age=0";
    router.push(`/g/${data}`);
  }

  return (
    <main className="mx-auto mt-16 flex max-w-sm flex-col gap-4 text-center">
      <h1 className="text-2xl font-bold">グループへの招待</h1>
      {!code ? <p className="text-sm text-red-700">招待リンクが正しくありません。</p> : signedIn ? (
        <div className="card flex flex-col gap-3">
          <p className="text-sm text-gray-600">招待を受けて、グループに参加します。</p>
          <button className="btn-primary" onClick={join} disabled={busy}>{busy ? "参加中…" : "グループに参加する"}</button>
          {err && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{err}</p>}
        </div>
      ) : (
        <div className="card flex flex-col gap-3">
          <p className="text-sm text-gray-600">KadaiHub のグループに招待されています。ログインすると、参加の確認画面に戻ります。</p>
          <Link href="/login" className="btn-primary">ログインして参加</Link>
          <Link href="/signup" className="btn">アカウントを作って参加</Link>
        </div>
      )}
    </main>
  );
}
