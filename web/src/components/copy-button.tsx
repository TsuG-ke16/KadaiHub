"use client";
import { useState } from "react";

export default function CopyButton({ text, label = "コピー" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn !px-2 !py-1 text-xs"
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
