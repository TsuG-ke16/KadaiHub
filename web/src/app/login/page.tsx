"use client";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// 有効にするログイン方法。NEXT_PUBLIC_OAUTH_PROVIDERS="google,github" のように指定する(Supabase側の設定も必要)
const PROVIDERS = (process.env.NEXT_PUBLIC_OAUTH_PROVIDERS ?? "")
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);
const PROVIDER_LABEL: Record<string, string> = { google: "Google", github: "GitHub", discord: "Discord", azure: "Microsoft", apple: "Apple" };

const noop = () => () => {};
const detectDesktop = () => {
  const w = window as unknown as Record<string, unknown>;
  return !!w.__KADAIHUB_DESKTOP__ || !!w.__TAURI_INTERNALS__;
};
const oauthFailed = () => new URLSearchParams(location.search).get("error") === "oauth";

export default function LoginPage() {
  const router = useRouter();
  // デスクトップ版ではGoogle等のログインを出さない(埋め込み画面ではGoogleが拒否するため)。サーバー描画時は非表示扱い
  const isDesktop = useSyncExternalStore(noop, detectDesktop, () => true);
  const failed = useSyncExternalStore(noop, oauthFailed, () => false);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [err, setMsg] = useState("");
  const msg = err || (failed ? "ログインに失敗しました。もう一度お試しください。" : "");

  async function oauth(provider: string) {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: provider as "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
    if (error) setMsg(error.message);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { error } =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { nickname } } });
    if (error) return setMsg(error.message);
    if (mode === "up") setMsg("確認メールを送信しました。メールのリンクを開いてからログインしてください。");
    else router.replace("/");
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-20 flex max-w-sm flex-col gap-3">
      <h1 className="text-2xl font-bold">KadaiHub</h1>
      {mode === "up" && (
        <input className="rounded border p-2 text-black" placeholder="ニックネーム" value={nickname} maxLength={30} required onChange={(e) => setNickname(e.target.value)} />
      )}
      <input className="rounded border p-2 text-black" type="email" placeholder="メールアドレス" value={email} required onChange={(e) => setEmail(e.target.value)} />
      <input className="rounded border p-2 text-black" type="password" placeholder="パスワード(8文字以上)" value={password} minLength={8} required onChange={(e) => setPassword(e.target.value)} />
      <button className="rounded bg-indigo-600 p-2 text-white">{mode === "in" ? "ログイン" : "新規登録"}</button>
      <button type="button" className="text-sm underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "アカウントを作る" : "ログインに戻る"}
      </button>
      {!isDesktop && PROVIDERS.length > 0 && (
        <div className="flex flex-col gap-2 border-t pt-3">
          {PROVIDERS.map((p) => (
            <button key={p} type="button" onClick={() => oauth(p)} className="rounded border bg-white p-2 text-black">
              {PROVIDER_LABEL[p] ?? p} でログイン
            </button>
          ))}
        </div>
      )}
      {msg && <p className="text-sm text-red-600">{msg}</p>}
    </form>
  );
}
