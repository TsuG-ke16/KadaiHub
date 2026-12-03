"use client";
import { useState, useSyncExternalStore } from "react";
import { LIVE_KEY, getLiveMode, showNotification, type LiveMode } from "@/lib/notify";
import { detectDesktop, noopSubscribe } from "@/lib/desktop";
import { BellIcon } from "@/components/icons";
import { syncPushMode } from "@/lib/push-client";

const OPTIONS: [LiveMode, string, string][] = [
  ["all", "すべて", "新しい課題と、グループ内のすべての質問・回答"],
  ["mine", "自分に関係するものだけ(おすすめ)", "新しい課題と、自分が書き込んだ設問への返信"],
  ["off", "通知しない", ""],
];

export default function LiveSettings() {
  const isDesktop = useSyncExternalStore(noopSubscribe, detectDesktop, () => true);
  const stored = useSyncExternalStore(noopSubscribe, getLiveMode, () => "mine" as LiveMode);
  const [mode, setMode] = useState<LiveMode | null>(null);
  const cur = mode ?? stored;

  async function choose(m: LiveMode) {
    setMode(m);
    localStorage.setItem(LIVE_KEY, m);
    syncPushMode(m); // プッシュ通知の範囲にも反映
    // ブラウザ版は通知の許可が必要(デスクトップ版は不要)
    if (m !== "off" && !isDesktop && typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission();
  }

  return (
    <section className="card flex flex-col gap-3">
      <div>
        <h2 className="flex items-center gap-1.5 font-bold"><BellIcon />デスクトップ通知</h2>
        <p className="hint">{isDesktop ? "アプリが開いている間(トレイに隠れている間も)、Windowsの通知で知らせます。" : "このページを開いている間、ブラウザの通知で知らせます。常に通知を受け取りたい場合は、デスクトップ版アプリが便利です。"}この設定は、この端末だけに保存されます。</p>
      </div>
      <div className="flex flex-col gap-2">
        {OPTIONS.map(([v, label, desc]) => (
          <label key={v} className="flex cursor-pointer items-start gap-2 rounded-lg border border-gray-200 bg-white p-3 has-[:checked]:border-indigo-400 has-[:checked]:bg-indigo-50">
            <input type="radio" name="live" className="mt-1" checked={cur === v} onChange={() => choose(v)} />
            <span><span className="font-medium">{label}</span>{desc && <span className="block text-xs text-gray-500">{desc}</span>}</span>
          </label>
        ))}
      </div>
      <div><button className="btn" onClick={() => showNotification("テスト通知", "このように表示されます")}>テスト通知を出す</button></div>
    </section>
  );
}
