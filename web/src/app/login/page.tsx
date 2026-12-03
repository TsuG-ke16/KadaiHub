"use client";
import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { noopSubscribe } from "@/lib/desktop";
import { authErrorMessage, isEmail, type FieldErrors } from "@/lib/auth-errors";
import Field from "@/components/field";
import OAuthButtons from "@/components/oauth-buttons";

const oauthFailed = () => new URLSearchParams(location.search).get("error") === "oauth";

export default function LoginPage() {
  const router = useRouter();
  const failed = useSyncExternalStore(noopSubscribe, oauthFailed, () => false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const message = formError || (failed ? "ログインに失敗しました。もう一度お試しください。" : "");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const next: FieldErrors = {};
    if (!email.trim()) next.email = "メールアドレスを入力してください。";
    else if (!isEmail(email)) next.email = "メールアドレスの形式が正しくありません。";
    if (!password) next.password = "パスワードを入力してください。";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return setFormError(authErrorMessage(error.message));
    router.replace("/");
    router.refresh();
  }

  return (
    <main className="mx-auto mt-10 flex max-w-sm flex-col gap-5">
      <div className="text-center">
        <h1 className="text-2xl font-bold">ログイン</h1>
        <p className="mt-1 text-sm text-gray-600">授業の課題を設問ごとに共有して、教室が違う友達にも質問できます。</p>
      </div>
      <form onSubmit={submit} noValidate className="card flex flex-col gap-4 !p-6">
        <OAuthButtons verb="ログイン" onError={setFormError} />
        <Field label="メールアドレス" error={errors.email}>
          {(p) => <input {...p} className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}
        </Field>
        <Field label="パスワード" error={errors.password}>
          {(p) => <input {...p} className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <button className="btn-primary !py-2.5" disabled={busy}>{busy ? "ログイン中…" : "ログイン"}</button>
        <div className="flex flex-wrap justify-between gap-2 text-sm">
          <Link href="/forgot-password" className="text-indigo-700 underline">パスワードを忘れた方</Link>
          <Link href="/signup" className="text-indigo-700 underline">アカウントを作る</Link>
        </div>
        {message && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{message}</p>}
      </form>
    </main>
  );
}
