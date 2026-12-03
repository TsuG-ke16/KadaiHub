import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { mailConfigured } from "@/lib/mail";
import NotifyForm from "./notify-form";
import LiveSettings from "./live-settings";
import PushSettings from "./push-settings";

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  const { data: s } = await supabase.from("notification_settings").select("email_enabled,remind_days").eq("user_id", u.user!.id).maybeSingle();
  return (
    <main className="flex flex-col gap-5">
      <header>
        <Link href="/" className="text-sm text-gray-500 hover:text-indigo-700">← ホーム</Link>
        <h1 className="text-xl font-bold">通知の設定</h1>
      </header>
      <LiveSettings />
      <PushSettings />
      <NotifyForm
        userId={u.user!.id}
        email={u.user!.email ?? ""}
        initial={{ enabled: s?.email_enabled ?? false, days: s?.remind_days ?? 1 }}
        mailReady={mailConfigured()}
      />
    </main>
  );
}
