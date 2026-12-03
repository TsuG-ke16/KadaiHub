"use client";
import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage, isEmail, type FieldErrors } from "@/lib/auth-errors";
import Field from "@/components/field";
import OAuthButtons from "@/components/oauth-buttons";

export default function SignupPage() {
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const next: FieldErrors = {};
    if (!nickname.trim()) next.nickname = "ニックネームを入力してください。";
    if (!email.trim()) next.email = "メールアドレスを入力してください。";
    else if (!isEmail(email)) next.email = "メールアドレスの形式が正しくありません。";
    if (!password) next.password = "パスワードを入力してください。";
    else if (password.length < 8) next.password = "パスワードは8文字以上にしてください。";
    if (!agree) next.agree = "利用規約とプライバシーポリシーへの同意が必要です。";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const { error } = await createClient().auth.signUp({
      email: email.trim(), password,
      options: { data: { nickname: nickname.trim(), terms_accepted_at: new Date().toISOString() }, emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error) return setFormError(authErrorMessage(error.message));
    setSent(true);
  }

  if (sent) {
    return (
      <main className="mx-auto mt-10 max-w-sm">
        <div className="card !p-6 text-center">
          <h1 className="text-lg font-bold">確認メールを送りました</h1>
          <p className="mt-2 text-sm text-gray-600">{email.trim()} に届いたメールのリンクを開くと、登録が完了します。届かないときは、迷惑メールのフォルダも確認してください。</p>
          <Link href="/login" className="btn mt-4">ログイン画面へ</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto mt-10 flex max-w-sm flex-col gap-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold">アカウントを作る</h1>
        <p className="mt-1 text-sm text-gray-600">登録は無料です。友達から聞いた招待コードで、グループに入れます。</p>
      </div>
      <form onSubmit={submit} noValidate className="card flex flex-col gap-4 !p-6">
        <OAuthButtons verb="登録" onError={setFormError} />
        <Field label="ニックネーム" hint="グループの友達に表示されます(30文字まで)。" error={errors.nickname}>
          {(p) => <input {...p} className="input" maxLength={30} autoComplete="nickname" value={nickname} onChange={(e) => setNickname(e.target.value)} />}
        </Field>
        <Field label="メールアドレス" error={errors.email}>
          {(p) => <input {...p} className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="パスワード" hint="8文字以上で入力してください。" error={errors.password}>
          {(p) => <input {...p} className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span><Link href="/terms" target="_blank" className="text-indigo-700 underline">利用規約</Link>と<Link href="/privacy" target="_blank" className="text-indigo-700 underline">プライバシーポリシー</Link>に同意します</span>
          </label>
          {errors.agree && <p className="mt-1 text-xs text-red-700">{errors.agree}</p>}
        </div>
        <button className="btn-primary !py-2.5" disabled={busy}>{busy ? "送信中…" : "アカウントを作る"}</button>
        <p className="text-center text-sm"><Link href="/login" className="text-indigo-700 underline">ログインに戻る</Link></p>
        {formError && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{formError}</p>}
      </form>
    </main>
  );
}
