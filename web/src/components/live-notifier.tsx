"use client";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { getLiveMode, showNotification } from "@/lib/notify";

type PostRow = { id: string; question_id: string; author_id: string | null; kind: string; body: string };
type AssignmentRow = { id: string; title: string; uploaded_by: string; course_id: string };

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "…" : s).replace(/\s+/g, " ");

// アプリを開いている間(デスクトップ版はトレイに常駐中も)、グループの新しい課題・投稿を受け取って通知する
export default function LiveNotifier() {
  useEffect(() => {
    const supabase = createClient();
    let stop = () => {};

    async function start() {
      stop();
      const { data } = await supabase.auth.getUser();
      const me = data.user?.id;
      if (!me) return;

      const nick = async (id: string | null) =>
        id ? ((await supabase.from("profiles").select("nickname").eq("id", id).maybeSingle()).data?.nickname ?? "誰か") : "誰か";

      const channel = supabase
        .channel("live-notify")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts" }, async (p) => {
          const row = p.new as PostRow;
          const mode = getLiveMode();
          if (mode === "off" || row.author_id === me || row.kind === "ai") return;
          if (mode === "mine") {
            // 自分が書き込んだ設問のスレッドだけ
            const { count } = await supabase.from("posts").select("id", { count: "exact", head: true }).eq("question_id", row.question_id).eq("author_id", me);
            if (!count) return;
          }
          const { data: q } = await supabase.from("questions").select("label,assignments(title)").eq("id", row.question_id).maybeSingle();
          const a = q?.assignments as unknown as { title: string } | { title: string }[] | null;
          const title = (Array.isArray(a) ? a[0]?.title : a?.title) ?? "";
          const what = row.kind === "question" ? "質問" : row.kind === "answer" ? "回答" : "コメント";
          showNotification(`${what}: ${cut(`${title} ${q?.label ?? ""}`, 50)}`, `${await nick(row.author_id)}: ${cut(row.body, 100)}`, row.id);
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "assignments" }, async (p) => {
          const row = p.new as AssignmentRow;
          if (getLiveMode() === "off" || row.uploaded_by === me) return;
          const { data: c } = await supabase.from("courses").select("name").eq("id", row.course_id).maybeSingle();
          showNotification(`新しい課題: ${cut(row.title, 60)}`, `${c?.name ?? ""} ・ ${await nick(row.uploaded_by)} さんが投稿しました`, row.id);
        })
        .subscribe();
      stop = () => { supabase.removeChannel(channel); };
    }

    start();
    // ログイン/ログアウトに合わせて受信を切り替える
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") start();
      if (event === "SIGNED_OUT") stop();
    });
    return () => { sub.subscription.unsubscribe(); stop(); };
  }, []);
  return null;
}
