import { createClient, getClaims } from "@/lib/supabase/server";
import JoinClient from "./join-client";

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = await createClient();
  const signedIn = !!(await getClaims(supabase));
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  return <JoinClient code={clean} signedIn={signedIn} />;
}
