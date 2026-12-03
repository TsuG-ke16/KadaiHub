"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { extractLines } from "@/lib/split/extract";
import { splitQuestions, type Question } from "@/lib/split/splitter";

type Course = { id: string; name: string };

export default function UploadPage() {
  const { groupId } = useParams<{ groupId: string }>();
  const router = useRouter();
  const supabase = createClient();
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState("");
  const [newCourse, setNewCourse] = useState("");
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("courses").select("id,name").eq("group_id", groupId).eq("archived", false).then(({ data }) => {
      setCourses(data ?? []);
      if (data?.[0]) setCourseId(data[0].id);
    });
  }, [groupId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function onFile(f: File | null) {
    setFile(f);
    setQs([]);
    if (!f) return;
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ""));
    try {
      const r = splitQuestions(await extractLines(f));
      setQs(r.questions);
      setNote(r.confident ? `${r.questions.length}問に分割しました。内容を確認・修正してください。` : "設問を自動で見つけられませんでした。手動で分けてください。");
    } catch (e) {
      setNote(String(e));
    }
  }

  const move = (i: number, d: number) => setQs((a) => { const b = [...a]; [b[i], b[i + d]] = [b[i + d], b[i]]; return b; });
  const merge = (i: number) => setQs((a) => a.flatMap((q, k) => k === i ? [{ label: q.label, body: q.body + "\n" + a[i + 1].body }] : k === i + 1 ? [] : [q]));

  async function save() {
    if (!file || !qs.length) return;
    setBusy(true);
    const uid = (await supabase.auth.getUser()).data.user!.id;
    let cid = courseId;
    if (newCourse.trim()) {
      const { data, error } = await supabase.from("courses").insert({ group_id: groupId, name: newCourse.trim(), created_by: uid }).select("id").single();
      if (error) { setBusy(false); return setNote(error.message); }
      cid = data.id;
    }
    if (!cid) { setBusy(false); return setNote("授業を選ぶか、新しい授業名を入力してください"); }

    const ext = file.name.split(".").pop()!.toLowerCase();
    const path = `${groupId}/${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from("assignments").upload(path, file);
    if (up.error) { setBusy(false); return setNote(up.error.message); }

    const { data: a, error } = await supabase.from("assignments").insert({
      group_id: groupId, course_id: cid, title, uploaded_by: uid, file_path: path,
      due_at: due ? new Date(due).toISOString() : null,
    }).select("id").single();
    if (error) { setBusy(false); return setNote(error.message); }

    const { error: qe } = await supabase.from("questions").insert(
      qs.map((q, i) => ({ group_id: groupId, assignment_id: a.id, label: q.label, body: q.body, sort_order: i })),
    );
    if (qe) { setBusy(false); return setNote(qe.message); }
    router.push(`/g/${groupId}/a/${a.id}`);
  }

  return (
    <main className="flex flex-col gap-3">
      <h1 className="text-xl font-bold">課題をアップロード</h1>
      <input type="file" accept=".pdf,.docx" onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      <input className="rounded border p-2 text-black" placeholder="タイトル" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="flex gap-2">
        <select className="rounded border p-2 text-black" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input className="flex-1 rounded border p-2 text-black" placeholder="または新しい授業名" value={newCourse} onChange={(e) => setNewCourse(e.target.value)} />
      </div>
      <label className="text-sm">提出期限(任意) <input type="datetime-local" className="rounded border p-1 text-black" value={due} onChange={(e) => setDue(e.target.value)} /></label>

      {note && <p className="text-sm text-indigo-700">{note}</p>}
      <ol className="flex flex-col gap-2">
        {qs.map((q, i) => (
          <li key={i} className="rounded border bg-white p-2 dark:bg-gray-900">
            <div className="flex gap-1">
              <input className="flex-1 rounded border p-1 text-sm text-black" value={q.label} onChange={(e) => setQs((a) => a.map((x, k) => k === i ? { ...x, label: e.target.value } : x))} />
              <button disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
              <button disabled={i === qs.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button disabled={i === qs.length - 1} onClick={() => merge(i)} title="次の設問と統合">統合</button>
              <button onClick={() => setQs((a) => a.filter((_, k) => k !== i))}>削除</button>
            </div>
            <textarea className="mt-1 h-24 w-full rounded border p-1 text-sm text-black" value={q.body} onChange={(e) => setQs((a) => a.map((x, k) => k === i ? { ...x, body: e.target.value } : x))} />
          </li>
        ))}
      </ol>
      {file && <button className="self-start rounded border px-2 py-1 text-sm" onClick={() => setQs((a) => [...a, { label: `設問${a.length + 1}`, body: "" }])}>＋設問を追加</button>}
      <button disabled={busy || !qs.length || !title} onClick={save} className="rounded bg-indigo-600 p-2 text-white disabled:opacity-40">{busy ? "保存中…" : "この内容で公開"}</button>
    </main>
  );
}
