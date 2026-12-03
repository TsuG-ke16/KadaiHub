import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";

// OAuth(Googleなど)のログイン後に戻ってくる場所。認可コードをセッションに交換する。
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // デスクトップ版から始めたログインなら、アプリへ戻る画面へ
      const store = await cookies();
      if (store.get("kh_desktop")?.value === "1") {
        store.delete("kh_desktop");
        return NextResponse.redirect(`${origin}/auth/desktop-done`);
      }
      return NextResponse.redirect(`${origin}/`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=oauth`);
}
