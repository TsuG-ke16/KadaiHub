"use client";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { announce } from "@/lib/push-client";
import { formatDateTime } from "@/lib/datetime";

type Post = { id: string; author_id: string | null; kind: string; body: string; created_at: string; edited_at: string | null; pending?: boolean };
type Kind = "question" | "answer" | "comment";
const KIND_LABEL: Record<string, string> = { question: "質問", answer: "回答", comment: "コメント" };

export default function Thread(props: { aiEnabled: boolean; groupId: string; questionId: string; userId: string; canModerate: boolean; status: string; names: Record<string, string>; initialPosts: Post[] }) {
  const [supabase] = useState(() => createClient());
  const [posts, setPosts] = useState<Post[]>(props.initialPosts);
  const [names, setNames] = useState(props.names);
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<Kind>("question");
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false); // state は反映が遅れるので、二重送信の防止には ref を使う
  const [notice, setNotice] = useState("");
  const [err, setErr] = useState("");
  const [solved, setSolved] = useState(props.status === "solved");
  const [editing, setEditing] = useState<{ id: string; body: string } | null>(null);
  // AIの結果は、ボタンを押したときだけ表示する(自動表示しない)
  const [ai, setAi] = useState<{ hint?: string; answer?: string }>({});
  const [loading, setLoading] = useState<"" | "hint" | "answer">("");

  // 他の人の投稿・編集・削除を、画面を開いたまま反映する
  useEffect(() => {
    const ch = supabase
      .channel(`thread-${props.questionId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "posts", filter: `question_id=eq.${props.questionId}` }, async (p) => {
        const row = p.new as Post;
        setPosts((cur) => (cur.some((x) => x.id === row.id) ? cur : [...cur, row]));
        if (row.author_id) {
          const { data } = await supabase.from("profiles").select("id,nickname").eq("id", row.author_id).maybeSingle();
          if (data) setNames((n) => ({ ...n, [data.id]: data.nickname }));
        }
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "posts", filter: `question_id=eq.${props.questionId}` }, (p) => {
        const row = p.new as Post;
        setPosts((cur) => cur.map((x) => (x.id === row.id ? { ...x, body: row.body, edited_at: row.edited_at } : x)));
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "posts" }, (p) => {
        const id = (p.old as { id?: string }).id;
        if (id) setPosts((cur) => cur.filter((x) => x.id !== id));
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [supabase, props.questionId]);

  function flash(msg: string) {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2500);
  }

  async function post(e?: React.FormEvent) {
    e?.preventDefault();
    const text = body.trim();
    if (!text || sendingRef.current) return;
    sendingRef.current = true; setSending(true); setErr("");
    // 先に画面へ出す(通信の結果を待たない)。失敗したら取り消して、入力を戻す
    const tmpId = `tmp-${crypto.randomUUID()}`;
    setPosts((cur) => [...cur, { id: tmpId, author_id: props.userId, kind, body: text, created_at: new Date().toISOString(), edited_at: null, pending: true }]);
    setBody("");
    const { data: row, error } = await supabase.from("posts")
      .insert({ group_id: props.groupId, question_id: props.questionId, author_id: props.userId, kind, body: text })
      .select("id,author_id,kind,body,created_at,edited_at").single();
    sendingRef.current = false; setSending(false);
    if (error || !row) {
      setPosts((cur) => cur.filter((x) => x.id !== tmpId));
      setBody(text);
      return setErr("投稿できませんでした。通信を確認して、もう一度お試しください。");
    }
    // 自分の投稿は、リアルタイムの通知が先に届いている場合があるので、重複させない
    setPosts((cur) => (cur.some((x) => x.id === row.id) ? cur.filter((x) => x.id !== tmpId) : cur.map((x) => (x.id === tmpId ? row : x))));
    announce("post", row.id);
    flash("投稿しました");
  }

  async function saveEdit() {
    if (!editing) return;
    const text = editing.body.trim();
    if (!text) return;
    const edited_at = new Date().toISOString();
    const { error } = await supabase.from("posts").update({ body: text, edited_at }).eq("id", editing.id);
    if (error) return setErr("保存できませんでした。もう一度お試しください。");
    setPosts((cur) => cur.map((x) => (x.id === editing.id ? { ...x, body: text, edited_at } : x)));
    setEditing(null);
    flash("変更を保存しました");
  }

  async function remove(p: Post) {
    if (!window.confirm("この投稿を削除しますか？元に戻せません。")) return;
    const { error } = await supabase.from("posts").delete().eq("id", p.id);
    if (error) return setErr("削除できませんでした。もう一度お試しください。");
    setPosts((cur) => cur.filter((x) => x.id !== p.id));
    flash("削除しました");
  }

  async function toggleSolved() {
    const next = !solved;
    setSolved(next); setErr("");
    const { error } = await supabase.from("questions").update({ status: next ? "solved" : "open" }).eq("id", props.questionId);
    if (error) { setSolved(!next); return setErr("状態を変更できませんでした。もう一度お試しください。"); }
    flash(next ? "解決済みにしました" : "未解決に戻しました");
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
      <div className="flex items-center gap-3">
        {solved && <span className="rounded bg-green-50 px-2 py-0.5 text-sm font-medium text-green-700">解決済み</span>}
        <button type="button" onClick={toggleSolved} className="btn">{solved ? "未解決に戻す" : "解決済みにする"}</button>
      </div>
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

      {posts.length === 0 && <p className="rounded-lg bg-white p-4 text-center text-sm text-gray-500">まだ投稿がありません。分からないことを、最初に質問してみましょう。</p>}
      <ul className="flex flex-col gap-2">
        {posts.map((p) => {
          const mine = p.author_id === props.userId;
          const isEditing = editing?.id === p.id;
          return (
            <li key={p.id} className={`card transition-opacity ${p.pending ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-gray-500">
                  {KIND_LABEL[p.kind] ?? p.kind} ・ {p.author_id ? (names[p.author_id] ?? "削除済みユーザー") : "AI"} ・ {p.pending ? "送信中…" : formatDateTime(p.created_at)}
                  {p.edited_at && <span className="ml-1">(編集済み)</span>}
                </div>
                {!p.pending && !isEditing && (mine || props.canModerate) && (
                  <div className="flex shrink-0 gap-2 text-xs">
                    {mine && <button className="text-gray-500 hover:text-indigo-700" onClick={() => setEditing({ id: p.id, body: p.body })}>編集</button>}
                    <button className="text-gray-500 hover:text-red-700" onClick={() => remove(p)}>削除</button>
                  </div>
                )}
              </div>
              {isEditing ? (
                <div className="mt-2 flex flex-col gap-2">
                  <textarea className="input h-24" maxLength={8000} value={editing.body} onChange={(e) => setEditing({ id: p.id, body: e.target.value })} aria-label="投稿の内容を編集" />
                  <div className="flex gap-2">
                    <button className="btn-primary" onClick={saveEdit} disabled={!editing.body.trim()}>保存</button>
                    <button className="btn" onClick={() => setEditing(null)}>キャンセル</button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap">{p.body}</p>
              )}
            </li>
          );
        })}
      </ul>

      <form onSubmit={post} className="flex flex-col gap-2">
        <label className="label !mb-0" htmlFor="kind">投稿の種類</label>
        <select id="kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="input !w-32 !py-1">
          <option value="question">質問</option><option value="answer">回答</option><option value="comment">コメント</option>
        </select>
        <textarea
          required maxLength={8000} value={body} onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) post(); }}
          className="input h-24" placeholder="質問や回答を書く…(Ctrl+Enter で送信)" aria-label="投稿の内容"
        />
        <div className="flex items-center gap-3">
          <button className="btn-primary" disabled={sending || !body.trim()}>{sending ? "送信中…" : "投稿"}</button>
          <span role="status" aria-live="polite" className="text-sm text-green-700">{notice}</span>
        </div>
        {err && <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      </form>
    </section>
  );
}
