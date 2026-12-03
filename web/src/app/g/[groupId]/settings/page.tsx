import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MemberActions from "./member-actions";

export default async function SettingsPage({ params }: { params: Promise<{ groupId: string }> }) {
  const { groupId } = await params;
  const supabase = await createClient();
  const { data: group } = await supabase.from("groups").select("id,name,created_by").eq("id", groupId).single();
  if (!group) notFound();
  const { data: userData } = await supabase.auth.getUser();
  const me = userData.user!.id;
  const { data: members } = await supabase.from("group_members").select("user_id").eq("group_id", groupId).order("joined_at");
  const ids = (members ?? []).map((m) => m.user_id as string);
  const { data: profiles } = await supabase.from("profiles").select("id,nickname").in("id", ids);
  const names = new Map(profiles?.map((p) => [p.id as string, p.nickname as string]));
  const list = ids.map((userId) => ({ userId, nickname: names.get(userId) ?? "(名前なし)" }));

  return (
    <main className="flex flex-col gap-5">
      <header>
        <Link href={`/g/${groupId}`} className="text-sm text-gray-500 hover:text-indigo-700">← {group.name}</Link>
        <h1 className="gradient-text text-2xl font-black">グループの管理</h1>
      </header>
      <MemberActions groupId={groupId} groupName={group.name} ownerId={group.created_by} meId={me} members={list} />
    </main>
  );
}
