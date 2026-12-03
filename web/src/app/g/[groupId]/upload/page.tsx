"use client";
import { useEffect, useRef, useState } from "react";
import Section from "@/components/section";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { extractLines } from "@/lib/split/extract";
import { splitQuestions, type Question } from "@/lib/split/splitter";
import { announce } from "@/lib/push-client";
import { fromJstInput } from "@/lib/datetime";

type Course = { id: string; name: string };
const NEW = "__new__";

function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children: React.ReactNode }) {
  return (
    <Section title={<>
      <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${done ? "bg-green-500 text-white" : "bg-indigo-200 text-indigo-900"}`}>{done ? "✓" : n}</span>
      {title}
    </>}>
      {children}
    </Section>
  );
}

export default function UploadPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const router = useRouter();
  const supabase = createClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [courseId, setCourseId] = useState(NEW); // NEW = 新しい授業を作る
  const [newCourse, setNewCourse] = useState("");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [note, setNote] = useState<{ kind: "ok" | "warn" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  useEffect(() => {
    supabase.from("courses").select("id,name").eq("group_id", groupId).eq("archived", false).order("created_at").then(({ data }) => {
      setCourses(data ?? []);
      if (data?.[0]) setCourseId(data[0].id);
    });
  }, [groupId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function onFile(f: File | null) {
    setFile(f);
    setQs([]);
    setNote(null);
    if (!f) return;
    if (!/\.(pdf|docx)$/i.test(f.name)) {
      setFile(null);
      return setNote({ kind: "err", text: "PDF か Word(.docx)のファイルを選んでください。古い .doc 形式は、Wordで .docx に保存し直してください。" });
    }
    if (f.size > 20 * 1024 * 1024) {
      setFile(null);
      return setNote({ kind: "err", text: "ファイルが大きすぎます(20MBまで)。" });
    }
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
    try {
      const r = splitQuestions(await extractLines(f));
      setQs(r.questions);
      setNote(r.confident
        ? { kind: "ok", text: `${r.questions.length}個の設問に分けました。下で内容を確認して、おかしいところは直してください。` }
        : { kind: "warn", text: "設問番号を自動で見つけられませんでした。下の「＋設問を追加」で、手動で分けてください。" });
    } catch (e) {
      setNote({ kind: "err", text: `ファイルを読み取れませんでした: ${String(e)}` });
    }
  }

  const move = (i: number, d: number) => setQs((a) => { const b = [...a]; [b[i], b[i + d]] = [b[i + d], b[i]]; return b; });
  const merge = (i: number) => setQs((a) => a.flatMap((q, k) => k === i ? [{ label: q.label, body: q.body + "\n" + a[i + 1].body }] : k === i + 1 ? [] : [q]));

  const needNewName = courseId === NEW;
  const missing =
    !file ? "ファイルを選んでください" :
    !title.trim() ? "タイトルを入力してください" :
    needNewName && !newCourse.trim() ? "授業名を入力してください" :
    !qs.length ? "設問が1つもありません。「＋設問を追加」で追加してください" :
    qs.some((q) => !q.body.trim()) ? "本文が空の設問があります。内容を入れるか、削除してください" : "";

  async function save() {
    if (missing || !file) return;
    setBusy(true);
    try {
      const uid = (await supabase.auth.getUser()).data.user!.id;
      let cid = courseId;
      if (needNewName) {
        const { data, error } = await supabase.from("courses").insert({ group_id: groupId, name: newCourse.trim(), created_by: uid }).select("id").single();
        if (error) throw error;
        cid = data.id;
      }
      const ext = file.name.split(".").pop()!.toLowerCase();
      const path = `${groupId}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from("assignments").upload(path, file);
      if (up.error) throw up.error;
      const { data: a, error } = await supabase.from("assignments").insert({
        group_id: groupId, course_id: cid, title: title.trim(), uploaded_by: uid, file_path: path,
        due_at: due ? fromJstInput(due) : null,
      }).select("id").single();
      if (error) throw error;
      const { error: qe } = await supabase.from("questions").insert(
        qs.map((q, i) => ({ group_id: groupId, assignment_id: a.id, label: q.label.trim() || `設問${i + 1}`, body: q.body, sort_order: i })),
      );
      if (qe) throw qe;
      announce("assignment", a.id);
      router.push(`/g/${groupId}/a/${a.id}`);
    } catch (e) {
      setBusy(false);
      setNote({ kind: "err", text: `保存に失敗しました: ${(e as { message?: string }).message ?? String(e)}` });
    }
  }

  const noteStyle = { ok: "bg-green-50 text-green-800", warn: "bg-amber-50 text-amber-800", err: "bg-red-50 text-red-700" };

  return (
    <main className="flex flex-col gap-6">
      <div>
        <Link href={`/g/${groupId}`} className="text-sm text-gray-500 hover:text-indigo-700">← グループに戻る</Link>
        <h1 className="text-2xl font-bold">課題をアップロード</h1>
        <p className="text-sm text-gray-500">課題のファイルを選ぶと、設問ごとに自動で分けます。グループのみんなが設問ごとに質問や回答を書けるようになります。</p>
      </div>

      <Step n={1} title="課題のファイルを選ぶ" done={!!file && qs.length > 0}>
        <div
          onClick={() => fileInput.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files?.[0] ?? null); }}
          className={`cursor-pointer rounded-lg border-2 border-dashed p-8 text-center transition ${drag ? "border-indigo-500 bg-indigo-50" : "border-gray-300 hover:border-indigo-400 hover:bg-indigo-50/40"}`}
        >
                    {file
            ? <p className="mt-1 font-semibold">{file.name}</p>
            : <p className="mt-1 font-semibold">ここにファイルをドラッグ、またはクリックして選択</p>}
          <p className="hint">PDF または Word(.docx)・20MBまで</p>
        </div>
        <input ref={fileInput} type="file" accept=".pdf,.docx" hidden onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
        {note && <p className={`mt-3 rounded-lg p-3 text-sm ${noteStyle[note.kind]}`}>{note.text}</p>}
      </Step>

      <Step n={2} title="課題の情報を入れる" done={!!title.trim() && (!needNewName || !!newCourse.trim())}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="label">タイトル</label>
            <input className="input" placeholder="例: 第5回 クラスの継承" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div>
            <label className="label">授業</label>
            <div className="flex flex-wrap gap-2">
              {courses?.map((c) => (
                <button key={c.id} type="button" onClick={() => setCourseId(c.id)} className={`chip ${courseId === c.id ? "border-indigo-300 bg-indigo-200 font-semibold text-indigo-900" : "border-gray-300 bg-white hover:border-indigo-400"}`}>{c.name}</button>
              ))}
              <button type="button" onClick={() => setCourseId(NEW)} className={`chip ${needNewName ? "border-indigo-300 bg-indigo-50 text-indigo-800" : "border-dashed border-gray-300 bg-white hover:border-indigo-400"}`}>＋ 新しい授業</button>
            </div>
            {needNewName && (
              <>
                <input className="input mt-2" placeholder="授業名を入力(例: プログラミング設計演習)" value={newCourse} onChange={(e) => setNewCourse(e.target.value)} />
                <p className="hint">{courses?.length ? "ほかの授業の課題なら、上の授業名を選びます。" : "まだ授業がないので、最初の授業名を入力してください。次回からは選ぶだけです。"}</p>
              </>
            )}
          </div>

          <div>
            <label className="label">提出期限 <span className="font-normal text-gray-400">(任意)</span></label>
            <input type="datetime-local" className="input !w-auto" value={due} onChange={(e) => setDue(e.target.value)} />
            <p className="hint">入れると、グループ全員の一覧に期限が表示されます。</p>
          </div>
        </div>
      </Step>

      <Step n={3} title="設問を確認する" done={qs.length > 0 && !qs.some((q) => !q.body.trim())}>
        {!file && <p className="text-sm text-gray-500">ファイルを選ぶと、ここに設問の一覧が出ます。</p>}
        {file && (
          <>
            <p className="hint mb-3">自動で分けた結果です。間違っていたら直せます。「統合」で次の設問とくっつけ、「削除」で要らない設問を消します。</p>
            <ol className="flex flex-col gap-3">
              {qs.map((q, i) => (
                <li key={i} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-900">{i + 1}</span>
                    <input className="input !w-auto min-w-0 flex-1 !py-1 text-sm" aria-label="設問の名前" value={q.label} onChange={(e) => setQs((a) => a.map((x, k) => k === i ? { ...x, label: e.target.value } : x))} />
                    <button className="btn !px-2 !py-1" disabled={i === 0} onClick={() => move(i, -1)} aria-label="上へ">↑</button>
                    <button className="btn !px-2 !py-1" disabled={i === qs.length - 1} onClick={() => move(i, 1)} aria-label="下へ">↓</button>
                    <button className="btn !px-2 !py-1" disabled={i === qs.length - 1} onClick={() => merge(i)} title="次の設問とくっつける">統合</button>
                    <button className="btn !px-2 !py-1 text-red-600" onClick={() => setQs((a) => a.filter((_, k) => k !== i))}>削除</button>
                  </div>
                  <textarea className="input mt-2 h-24 text-sm" aria-label="設問の本文" value={q.body} onChange={(e) => setQs((a) => a.map((x, k) => k === i ? { ...x, body: e.target.value } : x))} />
                </li>
              ))}
            </ol>
            <button className="btn mt-3" onClick={() => setQs((a) => [...a, { label: `設問${a.length + 1}`, body: "" }])}>＋ 設問を追加</button>
          </>
        )}
      </Step>

      <div className="glass sticky bottom-2 z-20 rounded-2xl p-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <p className="text-sm text-gray-500">{missing || "準備OK。公開するとグループのみんなに見えます。"}</p>
          <button disabled={busy || !!missing} onClick={save} className="btn-primary shrink-0">{busy ? "保存中…" : "この内容で公開"}</button>
        </div>
      </div>
    </main>
  );
}
