import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OpenApp from "./open-app";

// ブラウザでのログインが済んだあと、デスクトップアプリへセッションを渡す(kadaihub:// で起動)
export default async function DesktopDone() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  const s = data.session;
  if (!s) redirect("/login?error=oauth");
  const link = `kadaihub://auth?access_token=${encodeURIComponent(s.access_token)}&refresh_token=${encodeURIComponent(s.refresh_token)}`;
  return <OpenApp link={link} />;
}
