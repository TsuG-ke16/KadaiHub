import Link from "next/link";
import { createClient, getClaims } from "@/lib/supabase/server";
import { mailConfigured } from "@/lib/mail";
import NotifyForm from "./notify-form";
import LiveSettings from "./live-settings";
import ProfileForm from "./profile-form";
import PushSettings from "./push-settings";

export default async function SettingsPage() {
  const supabase = await createClient();
  const u = await getClaims(supabase);
  if (!u) return null;
  const { data: s } = await supabase.from("notification_settings").select("email_enabled,remind_days").eq("user_id", u.id).maybeSingle();
  const { data: prof } = await supabase.from("profiles").select("nickname").eq("id", u.id).maybeSingle();
  return (
    <main className="flex flex-col gap-5">
      <header>
        <Link href="/" className="text-sm text-gray-500 hover:text-indigo-700">← ホーム</Link>
        <h1 className="text-2xl font-bold">設定</h1>
      </header>
      <ProfileForm userId={u.id} nickname={prof?.nickname ?? ""} />
      <LiveSettings />
      <PushSettings />
      <NotifyForm
        userId={u.id}
        email={u.email}
        initial={{ enabled: s?.email_enabled ?? false, days: s?.remind_days ?? 1 }}
        mailReady={mailConfigured()}
      />
    </main>
  );
}
