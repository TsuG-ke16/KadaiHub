"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, isEmail } from "@/lib/auth-errors";
import Field from "@/components/field";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return setError("メールアドレスを入力してください。");
    if (!isEmail(email)) return setError("メールアドレスの形式が正しくありません。");
    setError(""); setBusy(true);
    const { error: err } = await createClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/auth/reset` });
    setBusy(false);
    if (err) return setError(authErrorMessage(err.message));
    setSent(true); // 登録の有無は知らせない(アカウントの存在を推測されないため)
  }

  return (
    <main className="mx-auto mt-10 flex max-w-sm flex-col gap-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold">パスワードの再設定</h1>
        <p className="mt-1 text-sm text-gray-600">登録したメールアドレスに、再設定用のリンクを送ります。</p>
      </div>
      {sent ? (
        <div className="card !p-6 text-center text-sm text-gray-700">
          <p>{email.trim()} が登録済みであれば、再設定のメールを送りました。メールのリンクを開いて、新しいパスワードを設定してください。</p>
          <p className="mt-2 text-xs text-gray-500">届かないときは、迷惑メールのフォルダを確認するか、しばらく待ってからもう一度お試しください。</p>
          <Link href="/login" className="btn mt-4">ログイン画面へ</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="card flex flex-col gap-4 !p-6">
          <Field label="メールアドレス" error={error}>
            {(p) => <input {...p} className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <button className="btn-primary !py-2.5" disabled={busy}>{busy ? "送信中…" : "再設定のメールを送る"}</button>
          <p className="text-center text-sm"><Link href="/login" className="text-indigo-700 underline">ログインに戻る</Link></p>
        </form>
      )}
    </main>
  );
}
