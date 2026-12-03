import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Body = { subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }; mode?: string; endpoint?: string };

// 購読の登録・更新(本人の行のみ。RLSで保証)
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { subscription: s, mode } = (await req.json()) as Body;
  if (!s?.endpoint || !s.keys?.p256dh || !s.keys.auth || !s.endpoint.startsWith("https://")) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const m = mode === "all" || mode === "off" ? mode : "mine";
  const { error } = await supabase.from("push_subscriptions").upsert({ endpoint: s.endpoint, user_id: data.user.id, p256dh: s.keys.p256dh, auth: s.keys.auth, mode: m });
  return error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { endpoint } = (await req.json()) as Body;
  if (!endpoint) return NextResponse.json({ error: "bad request" }, { status: 400 });
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return NextResponse.json({ ok: true });
}
