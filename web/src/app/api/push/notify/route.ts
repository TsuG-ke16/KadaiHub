import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "…" : s).replace(/\s+/g, " ");

// 投稿・課題を作った本人のブラウザから呼ばれ、同じグループの他のメンバーへWeb Pushを送る
export async function POST(req: Request) {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ sent: 0, reason: "push not configured" });
  const { kind, id } = (await req.json()) as { kind?: string; id?: string };
  if ((kind !== "post" && kind !== "assignment") || !id) return NextResponse.json({ error: "bad request" }, { status: 400 });

  // 本人の権限(RLS)で行を読む = グループのメンバーで、かつ自分が作ったものだけ通知できる。作成直後のものに限る
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const me = u.user.id;
  const fresh = (iso: string, sec: number) => Date.now() - new Date(iso).getTime() < sec * 1000;

  const admin = createAdminClient();
  let groupId: string, title: string, body: string, url: string, authorId: string, questionId: string | null = null;

  if (kind === "post") {
    const { data: p } = await supabase.from("posts").select("id,group_id,question_id,author_id,kind,body,created_at").eq("id", id).maybeSingle();
    if (!p || p.author_id !== me || p.kind === "ai" || !fresh(p.created_at, 120)) return NextResponse.json({ sent: 0 });
    const { data: q } = await supabase.from("questions").select("label,assignments(title)").eq("id", p.question_id).maybeSingle();
    const a = q?.assignments as unknown as { title: string } | { title: string }[] | null;
    const at = (Array.isArray(a) ? a[0]?.title : a?.title) ?? "";
    const { data: me2 } = await admin.from("profiles").select("nickname").eq("id", me).maybeSingle();
    const what = p.kind === "question" ? "質問" : p.kind === "answer" ? "回答" : "コメント";
    groupId = p.group_id; questionId = p.question_id; authorId = me;
    title = `${what}: ${cut(`${at} ${q?.label ?? ""}`, 50)}`;
    body = `${me2?.nickname ?? "誰か"}: ${cut(p.body, 100)}`;
    url = `/g/${p.group_id}/q/${p.question_id}`;
  } else {
    const { data: a } = await supabase.from("assignments").select("id,group_id,title,course_id,uploaded_by,created_at").eq("id", id).maybeSingle();
    if (!a || a.uploaded_by !== me || !fresh(a.created_at, 600)) return NextResponse.json({ sent: 0 });
    const [{ data: c }, { data: me2 }] = await Promise.all([
      admin.from("courses").select("name").eq("id", a.course_id).maybeSingle(),
      admin.from("profiles").select("nickname").eq("id", me).maybeSingle(),
    ]);
    groupId = a.group_id; authorId = me;
    title = `新しい課題: ${cut(a.title, 60)}`;
    body = `${c?.name ?? ""} ・ ${me2?.nickname ?? "誰か"} さんが投稿しました`;
    url = `/g/${a.group_id}/a/${a.id}`;
  }

  // 二重送信の防止(同じ行は1回だけ)
  const { error: dup } = await admin.from("push_sent").insert({ ref_id: id });
  if (dup) return NextResponse.json({ sent: 0 });

  const { data: members } = await admin.from("group_members").select("user_id").eq("group_id", groupId).neq("user_id", authorId);
  const ids = (members ?? []).map((m) => m.user_id);
  if (!ids.length) return NextResponse.json({ sent: 0 });
  const { data: subs } = await admin.from("push_subscriptions").select("endpoint,user_id,p256dh,auth,mode").in("user_id", ids).neq("mode", "off");
  // 「自分に関係するものだけ」の人には、自分が書き込んだ設問の投稿だけ送る
  let involved = new Set<string>();
  if (questionId) {
    const { data: ps } = await admin.from("posts").select("author_id").eq("question_id", questionId);
    involved = new Set((ps ?? []).map((x) => x.author_id as string));
  }
  const targets = (subs ?? []).filter((s) => kind === "assignment" || s.mode === "all" || involved.has(s.user_id));

  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "https://kadaihub.vercel.app", pub, priv);
  const payload = JSON.stringify({ title, body, url, tag: id });
  let sent = 0;
  await Promise.all(targets.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from("push_subscriptions").delete().eq("endpoint", s.endpoint); // 無効になった購読を掃除
    }
  }));
  return NextResponse.json({ sent });
}
