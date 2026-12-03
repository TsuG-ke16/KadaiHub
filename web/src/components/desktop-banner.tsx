"use client";
import { useState, useSyncExternalStore } from "react";
import { DESKTOP_DOWNLOAD_URL, detectDesktop, isWindowsBrowser, noopSubscribe } from "@/lib/desktop";
import { DownloadIcon } from "./icons";

const KEY = "kadaihub-dl-dismissed";

// Web版をブラウザで開いているWindowsの人にだけ、デスクトップ版の案内を出す
export default function DesktopBanner() {
  const isDesktop = useSyncExternalStore(noopSubscribe, detectDesktop, () => true);
  const isWindows = useSyncExternalStore(noopSubscribe, isWindowsBrowser, () => false);
  const dismissedBefore = useSyncExternalStore(noopSubscribe, () => localStorage.getItem(KEY) === "1", () => true);
  const [closed, setClosed] = useState(false);

  if (isDesktop || !isWindows || dismissedBefore || closed) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 bg-gray-800 px-4 py-2 text-sm text-white">
      <span className="flex-1">Windows版アプリなら <kbd className="rounded bg-white/20 px-1">Ctrl+Alt+K</kbd> ですぐ起動でき、閉じてもトレイに常駐します。</span>
      <a href={DESKTOP_DOWNLOAD_URL} className="inline-flex items-center gap-1 rounded bg-white px-3 py-1 font-semibold text-gray-900"><DownloadIcon size={15} />ダウンロード</a>
      <button
        aria-label="閉じる"
        onClick={() => { localStorage.setItem(KEY, "1"); setClosed(true); }}
      >✕</button>
    </div>
  );
}
