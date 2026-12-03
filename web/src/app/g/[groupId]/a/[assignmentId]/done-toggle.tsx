"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function DoneToggle({ assignmentId, initial, userId }: { assignmentId: string; initial: boolean; userId: string }) {
  const [done, setDone] = useState(initial);
  async function toggle() {
    const s = createClient();
    const { error } = done
      ? await s.from("completions").delete().eq("assignment_id", assignmentId).eq("user_id", userId)
      : await s.from("completions").insert({ assignment_id: assignmentId, user_id: userId });
    if (!error) setDone(!done);
  }
  return <button onClick={toggle} className={`rounded border px-2 py-1 ${done ? "bg-green-600 text-white" : ""}`}>{done ? "✅ やった" : "やった"}</button>;
}
