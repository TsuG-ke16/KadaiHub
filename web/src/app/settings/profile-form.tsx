"use client";
import { useState } from "react";
import Section from "@/components/section";
import { createClient } from "@/lib/supabase/client";

export default function ProfileForm({ userId, nickname }: { userId: string; nickname: string }) {
  const [supabase] = useState(() => createClient());
  const [name, setName] = useState(nickname);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function saveName(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setErr("");
    const v = name.trim();
    if (!v) return setErr("表示名を入力してください。");
    const { error } = await supabase.from("profiles").update({ nickname: v }).eq("id", userId);
    if (error) return setErr("表示名を保存できませんでした。もう一度お試しください。");
    setMsg("表示名を保存しました。");
  }
  async function savePw(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setErr("");
    if (pw.length < 8) return setErr("パスワードは8文字以上にしてください。");
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return setErr("パスワードを変更できませんでした。もう一度ログインし直してからお試しください。");
    setPw(""); setMsg("パスワードを変更しました。");
  }

  return (
    <Section title="プロフィール" className="flex flex-col gap-4">
      <form onSubmit={saveName} className="flex flex-col gap-2">
        <label className="label" htmlFor="nick">表示名(グループ内で他の人に見えます)</label>
        <div className="flex gap-2">
          <input id="nick" className="input" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn shrink-0">保存</button>
        </div>
      </form>
      <form onSubmit={savePw} className="flex flex-col gap-2">
        <label className="label" htmlFor="pw">新しいパスワード(8文字以上)</label>
        <div className="flex gap-2">
          <input id="pw" type="password" autoComplete="new-password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} />
          <button className="btn shrink-0">変更</button>
        </div>
      </form>
      <p role="status" aria-live="polite" className="text-sm text-green-700">{msg}</p>
      {err && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{err}</p>}
    </Section>
  );
}
