"use client";
import { useEffect, useState } from "react";
import { showNotification } from "@/lib/notify";
import { detectDesktop } from "@/lib/desktop";

export type Upcoming = { id: string; groupId: string; title: string; dueAt: string; course: string };

const KEY = "kadaihub-notified";

// 開いている間、期限が24時間以内の未完了課題を通知する(1課題につき1回)。通知は端末の許可が必要
export default function DeadlineReminder({ items }: { items: Upcoming[] }) {
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPerm(detectDesktop() ? "granted" : typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  }, []);

  useEffect(() => {
    if (perm !== "granted") return;
    const check = () => {
      const seen: string[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      const now = Date.now();
      for (const it of items) {
        const left = new Date(it.dueAt).getTime() - now;
        if (left > 0 && left <= 24 * 3600 * 1000 && !seen.includes(it.id)) {
          const h = Math.max(1, Math.round(left / 3600000));
          showNotification(`⏰ 提出期限まであと約${h}時間`, `${it.course ? it.course + "：" : ""}${it.title}`);
          seen.push(it.id);
        }
      }
      localStorage.setItem(KEY, JSON.stringify(seen.slice(-200)));
    };
    check();
    const t = setInterval(check, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [perm, items]);

  if (perm === "unsupported" || perm === "granted") return null;
  if (perm === "denied") return <p className="text-xs text-gray-500">通知がブロックされています。ブラウザの設定で許可すると、期限前にお知らせできます。</p>;
  return (
    <button className="btn !py-1 text-xs" onClick={async () => setPerm(await Notification.requestPermission())}>
      🔔 期限の通知をオンにする
    </button>
  );
}
