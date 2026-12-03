import { createClient } from "@supabase/supabase-js";

// service role。RLSを迂回するので、サーバー側の信頼できる処理(AI費用管理など)だけで使う。
export function createAdminClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}
