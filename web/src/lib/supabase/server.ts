import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (items) => {
          try {
            items.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Server Component から呼ばれた場合は無視(proxy がセッションを更新する)
          }
        },
      },
    },
  );
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

// ログイン中のユーザーのIDとメール。署名付きの認証情報(JWT)をその場で検証するだけで、Supabaseへの通信が要らない。
// (getUser() は毎回Supabaseへ問い合わせるので、1回の表示で何度も呼ぶと遅くなる)
export async function getClaims(supabase: ServerClient) {
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims;
  return c?.sub ? { id: c.sub, email: (c.email as string | undefined) ?? "" } : null;
}

export async function requireUserId(supabase: ServerClient) {
  const c = await getClaims(supabase);
  if (!c) throw new Error("not authenticated");
  return c.id;
}
