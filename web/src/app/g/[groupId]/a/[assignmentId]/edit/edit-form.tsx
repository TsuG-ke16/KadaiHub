"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// ISO → <input type="datetime-local"> の値(端末のローカル時刻)
function toLocal(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function EditForm({ groupId, assignmentId, initial, courses }: {
  groupId: string; assignmentId: string;
  initial: { title: string; dueAt: string | null; courseId: string };
  courses: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial.title);
  const [due, setDue] = useState(toLocal(initial.dueAt));
  const [courseId, setCourseId] = useState(initial.courseId);
  const [msg, setMsg] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await createClient().from("assignments")
      .update({ title: title.trim(), due_at: due ? new Date(due).toISOString() : null, course_id: courseId })
      .eq("id", assignmentId);
    if (error) return setMsg(error.message);
    router.replace(`/g/${groupId}/a/${assignmentId}`);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("この課題を削除しますか？設問とやりとりもすべて消えます。")) return;
    const { error } = await createClient().from("assignments").delete().eq("id", assignmentId);
    if (error) return setMsg(error.message);
    router.replace(`/g/${groupId}`);
    router.refresh();
  }

  return (
    <form onSubmit={save} className="card flex flex-col gap-4">
      <div>
        <label className="label" htmlFor="t">タイトル</label>
        <input id="t" className="input" value={title} maxLength={120} required onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="c">授業</label>
        <select id="c" className="input" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="d">提出期限</label>
        <div className="flex gap-2">
          <input id="d" type="datetime-local" className="input !w-auto" value={due} onChange={(e) => setDue(e.target.value)} />
          {due && <button type="button" className="btn" onClick={() => setDue("")}>期限なしにする</button>}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button className="btn-primary" disabled={!title.trim()}>保存</button>
        <button type="button" className="btn !text-rose-600 hover:!bg-rose-50" onClick={remove}>この課題を削除</button>
      </div>
      {msg && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-600">{msg}</p>}
    </form>
  );
}
