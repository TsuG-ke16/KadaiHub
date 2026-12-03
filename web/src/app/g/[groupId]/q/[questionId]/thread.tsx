"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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
    const { error } = await createClient().from("posts").insert({ group_id: props.groupId, question_id: props.questionId, author_id: props.userId, kind, body });
    if (error) return setErr(error.message);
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
        <button onClick={() => ask("hint")} disabled={!!loading} className="rounded border px-3 py-1">💡 {loading === "hint" ? "考え中…" : "ヒントを見る"}</button>
        <button onClick={() => ask("answer")} disabled={!!loading} className="rounded border px-3 py-1">✅ {loading === "answer" ? "考え中…" : "答えを見る"}</button>
      </div>}
      {(["hint", "answer"] as const).map((k) => ai[k] && (
        <div key={k} className="rounded border-l-4 border-purple-500 bg-purple-50 p-3 text-black">
          <b>🤖 AI{k === "hint" ? "のヒント" : "の答えと解説"}</b>
          <span className="ml-2 text-xs">間違っている場合があります</span>
          <p className="mt-1 whitespace-pre-wrap">{ai[k]}</p>
        </div>
      ))}
      {err && <p className="text-sm text-red-600">{err}</p>}

      <ul className="flex flex-col gap-2">
        {props.initialPosts.map((p) => (
          <li key={p.id} className="rounded border bg-white p-3 dark:bg-gray-900">
            <div className="text-xs text-gray-500">{KIND_LABEL[p.kind] ?? p.kind} ・ {p.author_id ? (props.names[p.author_id] ?? "削除済みユーザー") : "AI"} ・ {new Date(p.created_at).toLocaleString("ja-JP")}</div>
            <p className="whitespace-pre-wrap">{p.body}</p>
          </li>
        ))}
      </ul>

      <form onSubmit={post} className="flex flex-col gap-2">
        <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className="w-32 rounded border p-1 text-black">
          <option value="question">質問</option><option value="answer">回答</option><option value="comment">コメント</option>
        </select>
        <textarea required maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)} className="h-24 rounded border p-2 text-black" placeholder="質問や回答を書く…" />
        <button className="self-start rounded bg-indigo-600 px-4 py-2 text-white">投稿</button>
      </form>
    </section>
  );
}
