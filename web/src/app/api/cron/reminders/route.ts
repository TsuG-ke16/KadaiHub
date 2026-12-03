import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mailConfigured, sendMail } from "@/lib/mail";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "https://kadaihub.vercel.app";
const fmt = (iso: string) => new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

// Vercel Cron から毎日呼ばれる。通知をオンにした人へ、期限が近い未完了の課題をまとめて1通送る
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!mailConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "メール送信は未設定です" }, { status: 503 });

  const admin = createAdminClient();
  const now = Date.now();
  const { data: settings } = await admin.from("notification_settings").select("user_id,remind_days").eq("email_enabled", true);
  let sent = 0;
  for (const s of settings ?? []) {
    const { data: mem } = await admin.from("group_members").select("group_id").eq("user_id", s.user_id);
    const gids = (mem ?? []).map((m) => m.group_id);
    if (!gids.length) continue;
    const [{ data: due }, { data: done }, { data: logged }] = await Promise.all([
      admin.from("assignments").select("id,group_id,title,due_at,course_id").in("group_id", gids)
        .gt("due_at", new Date(now).toISOString()).lte("due_at", new Date(now + s.remind_days * 86400000).toISOString()).order("due_at"),
      admin.from("completions").select("assignment_id").eq("user_id", s.user_id),
      admin.from("reminder_log").select("assignment_id").eq("user_id", s.user_id),
    ]);
    const skip = new Set([...(done ?? []), ...(logged ?? [])].map((r) => r.assignment_id));
    const items = (due ?? []).filter((a) => !skip.has(a.id));
    if (!items.length) continue;
    const { data: courses } = await admin.from("courses").select("id,name").in("id", [...new Set(items.map((i) => i.course_id))]);
    const cname = new Map(courses?.map((c) => [c.id, c.name as string]));
    const { data: u } = await admin.auth.admin.getUserById(s.user_id);
    if (!u.user?.email) continue;
    const lines = items.map((a) => `・${cname.get(a.course_id) ?? ""} ${a.title}\n  期限: ${fmt(a.due_at!)}\n  ${BASE}/g/${a.group_id}/a/${a.id}`);
    const ok = await sendMail(u.user.email, `[KadaiHub] 提出期限が近い課題が${items.length}件あります`,
      `期限が近い未完了の課題です。\n\n${lines.join("\n\n")}\n\n通知の設定は ${BASE}/settings で変更できます。`);
    if (ok) {
      await admin.from("reminder_log").upsert(items.map((a) => ({ user_id: s.user_id, assignment_id: a.id })));
      sent++;
    }
  }
  return NextResponse.json({ sent });
}
