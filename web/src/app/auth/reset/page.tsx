"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { authErrorMessage } from "@/lib/auth-errors";
import Field from "@/components/field";

// メールの再設定リンクから開かれる。リンクの code をセッションに交換してから、新しいパスワードを設定する
export default function ResetPage() {
  const router = useRouter();
  const [state, setState] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const code = new URLSearchParams(location.search).get("code");
    (async () => {
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        history.replaceState(null, "", location.pathname);
        if (error) return setState("invalid");
      }
      const { data } = await supabase.auth.getUser();
      setState(data.user ? "ready" : "invalid");
    })();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    const next: typeof errors = {};
    if (!password) next.password = "新しいパスワードを入力してください。";
    else if (password.length < 8) next.password = "パスワードは8文字以上にしてください。";
    if (password && confirm !== password) next.confirm = "同じパスワードを入力してください。";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (error) return setFormError(authErrorMessage(error.message));
    router.replace("/");
    router.refresh();
  }

  if (state === "checking") return <main className="mx-auto mt-24 max-w-sm text-center text-gray-600">確認しています…</main>;
  if (state === "invalid") {
    return (
      <main className="mx-auto mt-10 max-w-sm">
        <div className="card !p-6 text-center">
          <h1 className="text-lg font-bold">リンクが使えません</h1>
          <p className="mt-2 text-sm text-gray-600">リンクの有効期限が切れているか、すでに使われています。もう一度、再設定のメールを送ってください。</p>
          <Link href="/forgot-password" className="btn-primary mt-4">再設定のメールを送る</Link>
        </div>
      </main>
    );
  }
  return (
    <main className="mx-auto mt-10 flex max-w-sm flex-col gap-5">
      <h1 className="text-center text-xl font-bold">新しいパスワードを設定</h1>
      <form onSubmit={submit} noValidate className="card flex flex-col gap-4 !p-6">
        <Field label="新しいパスワード" hint="8文字以上で入力してください。" error={errors.password}>
          {(p) => <input {...p} className="input" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />}
        </Field>
        <Field label="新しいパスワード(確認)" error={errors.confirm}>
          {(p) => <input {...p} className="input" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />}
        </Field>
        <button className="btn-primary !py-2.5" disabled={busy}>{busy ? "保存中…" : "パスワードを変更する"}</button>
        {formError && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{formError}</p>}
      </form>
    </main>
  );
}
