"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { announce } from "@/lib/push-client";

type Post = { id: string; author_id: string | null; kind: string; body: string; created_at: string };
const KIND_LABEL: Record<string, string> = { question: "質問", answer: "回答", comment: "コメント" };

export default function Thread(props: { aiEnabled: boolean; groupId: string; questionId: string; userId: string; names: Record<string, string>; initialPosts: Post[] }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<"question" | "answer" | "comment">("question");
  // AIの結果は、ボタンを押したときだけ表示する(自動表示しない)
  const [ai, setAi] = useState<{ hint?: string; answer?: string }>({});
  const [loading, setLoading] = useState<"" | "hint" | "answer">("");
  const [err, setErr] = useState("");

  async function post(e: React.FormEvent) {
    e.preventDefault();
    const { data: row, error } = await createClient().from("posts").insert({ group_id: props.groupId, question_id: props.questionId, author_id: props.userId, kind, body }).select("id").single();
    if (error) return setErr(error.message);
    announce("post", row.id);
    setBody("");
    router.refresh();
  }

  async function ask(k: "hint" | "answer") {
    setLoading(k); setErr("");
    const res = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questionId: props.questionId, kind: k }) });
    const j = await res.json();
    setLoading("");
    if (!res.ok) return setErr(j.error ?? "AIの呼び出しに失敗しました");
    setAi((a) => ({ ...a, [k]: j.body }));
  }

  return (
    <section className="flex flex-col gap-3">
      {props.aiEnabled && <div className="flex gap-2">
        <button onClick={() => ask("hint")} disabled={!!loading} className="btn">{loading === "hint" ? "考え中…" : "ヒントを見る"}</button>
        <button onClick={() => ask("answer")} disabled={!!loading} className="btn">{loading === "answer" ? "考え中…" : "答えを見る"}</button>
      </div>}
      {(["hint", "answer"] as const).map((k) => ai[k] && (
        <div key={k} className="rounded-lg border-l-4 border-gray-400 bg-gray-50 p-3 text-gray-900">
          <b>AI{k === "hint" ? "のヒント" : "の答えと解説"}</b>
          <span className="ml-2 text-xs">間違っている場合があります</span>
          <p className="mt-1 whitespace-pre-wrap">{ai[k]}</p>
        </div>
      ))}
      {err && <p className="text-sm text-red-600">{err}</p>}

      {props.initialPosts.length === 0 && <p className="rounded-lg bg-white p-4 text-center text-sm text-gray-500">まだ投稿がありません。分からないことを、最初に質問してみましょう。</p>}
      <ul className="flex flex-col gap-2">
        {props.initialPosts.map((p) => (
          <li key={p.id} className="card">
            <div className="text-xs text-gray-500">{KIND_LABEL[p.kind] ?? p.kind} ・ {p.author_id ? (props.names[p.author_id] ?? "削除済みユーザー") : "AI"} ・ {new Date(p.created_at).toLocaleString("ja-JP")}</div>
            <p className="whitespace-pre-wrap">{p.body}</p>
          </li>
        ))}
      </ul>

      <form onSubmit={post} className="flex flex-col gap-2">
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="input !w-32 !py-1">
          <option value="question">質問</option><option value="answer">回答</option><option value="comment">コメント</option>
        </select>
        <textarea required maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} className="input h-24" placeholder="質問や回答を書く…" />
        <button className="btn-primary self-start">投稿</button>
      </form>
    </section>
  );
}
