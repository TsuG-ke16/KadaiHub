"use client";
import { useState } from "react";
import Section from "@/components/section";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function GroupForms() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await createClient().rpc("create_group", { group_name: name });
    if (error) return setMsg(error.message);
    router.push(`/g/${data}`);
  }
  async function join(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await createClient().rpc("join_group", { invite: code });
    if (error) {
      return setMsg(error.message.includes("invalid") ? "招待コードが正しくないか、期限切れです。" : error.message.includes("too many") ? "試行が多すぎます。10分ほど待ってからやり直してください。" : error.message);
    }
    router.push(`/g/${data}`);
  }

  return (
    <section className="grid gap-4 sm:grid-cols-2">
      <Section title="招待コードで参加" className="flex flex-col gap-3"><form onSubmit={join} className="flex flex-col gap-3">
        <p className="hint !mt-0">友達から教えてもらった10文字のコードを入れてください。</p>
        <input className="input font-mono uppercase tracking-widest" placeholder="例: AB3D5FGH7K" value={code} required onChange={(e) => setCode(e.target.value)} />
        <button className="btn-primary">参加する</button>
      </form></Section>
      <Section title="グループを作る" className="flex flex-col gap-3"><form onSubmit={create} className="flex flex-col gap-3">
        <p className="hint !mt-0">学科やクラスなど、課題を共有したい人の集まりです。作ると招待コードが出ます。</p>
        <input className="input" placeholder="例: 2年 情報科" value={name} required maxLength={60} onChange={(e) => setName(e.target.value)} />
        <button className="btn">グループを作成</button>
      </form></Section>
      {msg && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{msg}</p>}
    </section>
  );
}
