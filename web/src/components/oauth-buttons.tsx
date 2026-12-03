"use client";
import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { detectDesktop, noopSubscribe } from "@/lib/desktop";

// 有効にするログイン方法。NEXT_PUBLIC_OAUTH_PROVIDERS="google,github" のように指定する(Supabase側の設定も必要)
const PROVIDERS = (process.env.NEXT_PUBLIC_OAUTH_PROVIDERS ?? "").split(",").map((p) => p.trim()).filter(Boolean);
const LABEL: Record<string, string> = { google: "Google", github: "GitHub", discord: "Discord", azure: "Microsoft", apple: "Apple" };

export default function OAuthButtons({ verb, onError }: { verb: "ログイン" | "登録"; onError: (m: string) => void }) {
  // デスクトップ版は、システムのブラウザでログインして戻ってくる。サーバー描画時は true 扱い
  const isDesktop = useSyncExternalStore(noopSubscribe, detectDesktop, () => true);
  if (!PROVIDERS.length) return null;

  async function go(provider: string) {
    if (isDesktop) { location.assign(new URL(`/auth/desktop-start?provider=${provider}`, location.origin).href); return; }
    const { error } = await createClient().auth.signInWithOAuth({ provider: provider as "google", options: { redirectTo: `${location.origin}/auth/callback`, queryParams: { prompt: "select_account" } } });
    if (error) onError("ログインを開始できませんでした。もう一度お試しください。");
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        {PROVIDERS.map((p) => (
          <button key={p} type="button" onClick={() => go(p)} className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white p-2.5 font-medium text-gray-800 transition hover:border-indigo-300 hover:bg-indigo-50">
            {p === "google" && <GoogleLogo />}
            {LABEL[p] ?? p} で{verb}
          </button>
        ))}
        {isDesktop && <p className="text-center text-xs text-gray-500">ブラウザが開きます。ログイン後に、このアプリへ自動で戻ります。</p>}
      </div>
      <div className="flex items-center gap-3 text-xs text-gray-500"><span className="h-px flex-1 bg-gray-300" />メールアドレスで<span className="h-px flex-1 bg-gray-300" /></div>
    </>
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
