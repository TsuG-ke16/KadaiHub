"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [msg, setMsg] = useState("");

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
      {msg && <p className="text-sm text-red-600">{msg}</p>}
    </form>
  );
}
