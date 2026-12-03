"use client";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { detectDesktop, noopSubscribe } from "@/lib/desktop";

// 有効にするログイン方法。NEXT_PUBLIC_OAUTH_PROVIDERS="google,github" のように指定する(Supabase側の設定も必要)
const PROVIDERS = (process.env.NEXT_PUBLIC_OAUTH_PROVIDERS ?? "")
  .split(",")
  .map((p) => p.trim())
  .filter(Boolean);
const PROVIDER_LABEL: Record<string, string> = { google: "Google", github: "GitHub", discord: "Discord", azure: "Microsoft", apple: "Apple" };

const oauthFailed = () => new URLSearchParams(location.search).get("error") === "oauth";

export default function LoginPage() {
  const router = useRouter();
  // デスクトップ版ではGoogle等のログインを出さない(埋め込み画面ではGoogleが拒否するため)。サーバー描画時は非表示扱い
  const isDesktop = useSyncExternalStore(noopSubscribe, detectDesktop, () => true);
  const failed = useSyncExternalStore(noopSubscribe, oauthFailed, () => false);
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

  const oauthButtons = PROVIDERS.length > 0 && (
    <>
      <div className="flex flex-col gap-2">
        {PROVIDERS.map((p) => (
          <button key={p} type="button" onClick={() => (isDesktop ? location.assign(new URL(`/auth/desktop-start?provider=${p}`, location.origin).href) : oauth(p))} className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white p-2.5 font-medium text-gray-800 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50">
            {p === "google" && <GoogleLogo />}
            {PROVIDER_LABEL[p] ?? p} で{mode === "in" ? "ログイン" : "登録"}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-3 text-xs text-gray-500">
        <span className="h-px flex-1 bg-gray-300" />メールアドレスで<span className="h-px flex-1 bg-gray-300" />
      </div>
    </>
  );

  return (
    <main className="mx-auto mt-10 flex max-w-sm flex-col gap-5">
    <div className="text-center">
      <div className="mx-auto mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-3xl font-black text-white shadow-xl shadow-indigo-300/60">K</div>
      <h1 className="gradient-text text-3xl font-black tracking-tight">KadaiHub</h1>
      <p className="mt-1 text-sm text-gray-600">課題を設問ごとに共有して、質問し合おう</p>
      <ul className="mt-3 flex flex-wrap justify-center gap-2 text-xs text-indigo-700">
        <li className="rounded-full bg-white/80 px-3 py-1 shadow-sm">📄 PDF/Wordを自動で設問分け</li>
        <li className="rounded-full bg-white/80 px-3 py-1 shadow-sm">💬 設問ごとに質問</li>
        <li className="rounded-full bg-white/80 px-3 py-1 shadow-sm">⏰ 期限を共有</li>
      </ul>
    </div>
    <form onSubmit={submit} className="card flex flex-col gap-3 !p-6">
      {oauthButtons}
      {mode === "up" && (
        <input className="input" placeholder="ニックネーム(友達に表示されます)" value={nickname} maxLength={30} required onChange={(e) => setNickname(e.target.value)} />
      )}
      <input className="input" type="email" placeholder="メールアドレス" value={email} required onChange={(e) => setEmail(e.target.value)} />
      <input className="input" type="password" placeholder="パスワード(8文字以上)" value={password} minLength={8} required onChange={(e) => setPassword(e.target.value)} />
      <button className="btn-primary !py-2.5">{mode === "in" ? "ログイン" : "新規登録"}</button>
      <button type="button" className="text-sm underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
        {mode === "in" ? "アカウントを作る" : "ログインに戻る"}
      </button>
      {isDesktop && PROVIDERS.length > 0 && <p className="text-center text-xs text-gray-500">Googleなどでログインすると、ブラウザが開きます。ログイン後に、このアプリへ自動で戻ります。</p>}
      {msg && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{msg}</p>}
    </form>
    </main>
  );
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}
