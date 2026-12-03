"use client";
import { useState } from "react";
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
    if (error) return setMsg(error.message.includes("invalid") ? "招待コードが正しくないか、期限切れです" : error.message);
    router.push(`/g/${data}`);
  }

  return (
    <section className="grid gap-4 sm:grid-cols-2">
      <form onSubmit={join} className="flex flex-col gap-2 rounded border bg-white p-3 dark:bg-gray-900">
        <h2 className="font-semibold">招待コードで参加</h2>
        <input className="rounded border p-2 uppercase text-black" placeholder="招待コード" value={code} required onChange={(e) => setCode(e.target.value)} />
        <button className="rounded bg-indigo-600 p-2 text-white">参加する</button>
      </form>
      <form onSubmit={create} className="flex flex-col gap-2 rounded border bg-white p-3 dark:bg-gray-900">
        <h2 className="font-semibold">グループを作る</h2>
        <input className="rounded border p-2 text-black" placeholder="グループ名(例: 2年 情報科)" value={name} required maxLength={60} onChange={(e) => setName(e.target.value)} />
        <button className="rounded border border-indigo-600 p-2 text-indigo-600">作成</button>
      </form>
      {msg && <p className="text-sm text-red-600 sm:col-span-2">{msg}</p>}
    </section>
  );
}
