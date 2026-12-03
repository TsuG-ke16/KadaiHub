"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { MailIcon } from "@/components/icons";

const DAYS = [[1, "1日前"], [2, "2日前"], [3, "3日前"], [7, "1週間前"]] as const;

export default function NotifyForm({ userId, email, initial, mailReady }: { userId: string; email: string; initial: { enabled: boolean; days: number }; mailReady: boolean }) {
  const [enabled, setEnabled] = useState(initial.enabled);
  const [days, setDays] = useState(initial.days);
  const [msg, setMsg] = useState("");

  async function save() {
    const { error } = await createClient().from("notification_settings").upsert({ user_id: userId, email_enabled: enabled, remind_days: days, updated_at: new Date().toISOString() });
    setMsg(error ? error.message : "保存しました");
  }

  async function test() {
    setMsg("送信中…");
    const res = await fetch("/api/notify/test", { method: "POST" });
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? `${email} にテストメールを送りました` : (j.error ?? "送信に失敗しました"));
  }

  return (
    <section className="card flex flex-col gap-4">
      <div>
        <h2 className="flex items-center gap-1.5 font-bold"><MailIcon />期限のメール通知</h2>
        <p className="hint">期限が近い未完了の課題を、毎朝8時ごろ、まとめて1通のメールでお知らせします。送り先: {email}</p>
        {!mailReady && <p className="mt-1 rounded-lg bg-amber-50 p-2 text-xs text-amber-700">メール送信はまだ準備中です。設定は保存できますが、準備が整うまでメールは届きません。</p>}
      </div>
      <label className="flex items-center gap-2 font-medium">
        <input type="checkbox" className="h-4 w-4" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        メールで通知を受け取る
      </label>
      <div>
        <label className="label" htmlFor="days">いつから知らせる？</label>
        <select id="days" className="input !w-auto" value={days} disabled={!enabled} onChange={(e) => setDays(Number(e.target.value))}>
          {DAYS.map(([v, l]) => <option key={v} value={v}>期限の{l}から</option>)}
        </select>
        <p className="hint">完了にした課題や、通知済みの課題は送りません。</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" onClick={save}>保存</button>
        <button className="btn" onClick={test} disabled={!mailReady}>テストメールを送る</button>
        {msg && <span className="text-sm text-gray-600">{msg}</span>}
      </div>
    </section>
  );
}
