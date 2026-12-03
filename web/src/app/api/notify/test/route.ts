import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { mailConfigured, sendMail } from "@/lib/mail";

// 設定画面の「テストメールを送る」。自分のアドレスにだけ送る
export async function POST() {
  if (!mailConfigured()) return NextResponse.json({ error: "メール送信はまだ設定されていません" }, { status: 503 });
  const { data } = await (await createClient()).auth.getUser();
  if (!data.user?.email) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const ok = await sendMail(data.user.email, "[KadaiHub] テストメール", "KadaiHub からのテストメールです。このメールが届いていれば、通知の設定は正常です。");
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "送信に失敗しました" }, { status: 502 });
}
