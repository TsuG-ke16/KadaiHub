"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CheckIcon } from "@/components/icons";

export default function DoneToggle({ assignmentId, initial, userId }: { assignmentId: string; initial: boolean; userId: string }) {
  const [done, setDone] = useState(initial);
  async function toggle() {
    const s = createClient();
    const { error } = done
      ? await s.from("completions").delete().eq("assignment_id", assignmentId).eq("user_id", userId)
      : await s.from("completions").insert({ assignment_id: assignmentId, user_id: userId });
    if (!error) setDone(!done);
  }
  return <button onClick={toggle} className={done ? "btn-primary !bg-green-700 hover:!bg-green-800" : "btn-primary"}>{done && <CheckIcon size={16} />}{done ? "完了済み(取り消す)" : "完了にする"}</button>;
}
