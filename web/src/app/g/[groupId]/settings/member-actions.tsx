"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Member = { userId: string; nickname: string };

export default function MemberActions({ groupId, groupName, ownerId, meId, members }: { groupId: string; groupName: string; ownerId: string; meId: string; members: Member[] }) {
  const router = useRouter();
  const isOwner = ownerId === meId;
  const [msg, setMsg] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  async function kick(m: Member) {
    if (!window.confirm(`${m.nickname} さんをグループから外しますか？(投稿した内容は残ります。招待コードがあれば再参加できます)`)) return;
    const { error } = await createClient().from("group_members").delete().eq("group_id", groupId).eq("user_id", m.userId);
    if (error) return setMsg(error.message);
    router.refresh();
  }

  async function transfer(m: Member) {
    if (!window.confirm(`オーナーを ${m.nickname} さんに譲りますか？あなたは一般メンバーになり、メンバーの管理やグループの削除ができなくなります。`)) return;
    const { error } = await createClient().rpc("transfer_ownership", { gid: groupId, new_owner: m.userId });
    if (error) return setMsg(error.message);
    router.refresh();
  }

  async function leave() {
    if (!window.confirm("このグループから抜けますか？")) return;
    const { error } = await createClient().from("group_members").delete().eq("group_id", groupId).eq("user_id", meId);
    if (error) return setMsg(error.message);
    router.replace("/");
    router.refresh();
  }

  async function removeGroup() {
    setBusy(true);
    const supabase = createClient();
    // 先にアップロード済みファイルを消す(グループ削除後はオーナー権限の確認ができないため)
    const { data: files } = await supabase.from("assignments").select("file_path").eq("group_id", groupId);
    const paths = (files ?? []).map((f: { file_path: string | null }) => f.file_path).filter((p): p is string => !!p);
    if (paths.length) await supabase.storage.from("assignments").remove(paths);
    const { error } = await supabase.from("groups").delete().eq("id", groupId);
    setBusy(false);
    if (error) return setMsg(error.message);
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <section className="card">
        <h2 className="mb-3 font-bold">メンバー({members.length}人)</h2>
        <ul className="divide-y divide-gray-100">
          {members.map((m) => (
            <li key={m.userId} className="flex items-center justify-between gap-3 py-2">
              <span className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-bold text-white">{m.nickname.slice(0, 1)}</span>
                <span className="font-medium">{m.nickname}</span>
                {m.userId === ownerId && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">オーナー</span>}
                {m.userId === meId && <span className="text-xs text-gray-400">(あなた)</span>}
              </span>
              {isOwner && m.userId !== meId && (
                <span className="flex gap-2">
                  <button className="btn !px-3 !py-1 text-xs" onClick={() => transfer(m)}>オーナーを譲る</button>
                  <button className="btn !px-3 !py-1 text-xs !text-rose-600 hover:!bg-rose-50" onClick={() => kick(m)}>外す</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>

      {!isOwner && (
        <section className="card">
          <h2 className="font-bold">グループから抜ける</h2>
          <p className="hint">抜けても、投稿した内容は残ります。</p>
          <button className="btn mt-2 !text-rose-600" onClick={leave}>抜ける</button>
        </section>
      )}

      {isOwner && (
        <section className="card !border-rose-200">
          <h2 className="font-bold text-rose-700">グループを削除する</h2>
          <p className="hint">課題・設問・投稿・アップロードしたファイルがすべて消え、元に戻せません。確認のため、グループ名「{groupName}」を入力してください。</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input className="input !w-auto flex-1" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={groupName} />
            <button className="btn-primary !from-rose-600 !via-rose-600 !to-red-600" disabled={confirm !== groupName || busy} onClick={removeGroup}>
              {busy ? "削除中…" : "完全に削除"}
            </button>
          </div>
        </section>
      )}
      {msg && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{msg}</p>}
    </>
  );
}
