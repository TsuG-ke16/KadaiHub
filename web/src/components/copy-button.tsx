"use client";
import { useState } from "react";

export default function CopyButton({ text, label = "コピー", primary = false }: { text: string; label?: string; primary?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className={`${primary ? "btn-primary" : "btn"} !px-3 !py-1 text-xs`}
      onClick={async () => {
        await navigator.clipboard.writeText(text.startsWith("/") ? location.origin + text : text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "コピーしました" : label}
    </button>
  );
}
