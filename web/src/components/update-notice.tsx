"use client";
import { useEffect, useState } from "react";
import { DESKTOP_DOWNLOAD_URL, detectDesktop } from "@/lib/desktop";

// デスクトップ版で、より新しいビルドが公開されていたら案内を出す(ビルド番号は殻が window に渡す。古い版は未設定=0)
export default function UpdateNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!detectDesktop()) return;
    const mine = Number((window as unknown as Record<string, unknown>).__KADAIHUB_BUILD__ ?? 0);
    fetch("/api/desktop-version").then((r) => r.json()).then((j: { latest: number }) => setShow(j.latest > mine)).catch(() => {});
  }, []);
  if (!show) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 bg-emerald-600 px-4 py-2 text-sm text-white">
      <span className="flex-1">🆕 アプリの新しい版があります。ダウンロードして実行すると、上書きで更新されます(設定やログインはそのままです)。</span>
      <a href={DESKTOP_DOWNLOAD_URL} className="rounded bg-white px-3 py-1 font-semibold text-emerald-700">更新する</a>
      <button aria-label="閉じる" onClick={() => setShow(false)}>✕</button>
    </div>
  );
}
