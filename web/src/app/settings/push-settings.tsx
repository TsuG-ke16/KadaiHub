"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { detectDesktop, noopSubscribe } from "@/lib/desktop";
import { VAPID_PUBLIC_KEY, currentSubscription, disablePush, enablePush, pushSupported } from "@/lib/push-client";
import { DownloadIcon, PhoneIcon } from "@/components/icons";

type InstallEvent = Event & { prompt: () => Promise<void> };

// スマホ・ブラウザ向けのプッシュ通知(閉じていても届く)と、ホーム画面へのインストール
export default function PushSettings() {
  const isDesktop = useSyncExternalStore(noopSubscribe, detectDesktop, () => true);
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    currentSubscription().then((s) => { setOn(!!s); setReady(true); });
    const h = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  if (isDesktop) return null; // デスクトップ版は、アプリ側のトースト通知を使う
  const supported = pushSupported() && !!VAPID_PUBLIC_KEY;

  async function toggle() {
    setMsg("");
    try {
      if (on) { await disablePush(); setOn(false); }
      else { await enablePush(); setOn(true); }
    } catch (e) { setMsg((e as Error).message); }
  }

  return (
    <section className="card flex flex-col gap-3">
      <div>
        <h2 className="flex items-center gap-1.5 font-bold"><PhoneIcon />スマホ・ブラウザへのプッシュ通知</h2>
        <p className="hint">アプリやブラウザを閉じていても、新しい課題や返信をスマホ・PCに通知します。通知の範囲は、上の「デスクトップ通知」の設定に従います。</p>
      </div>
      {supported ? (
        <div className="flex flex-wrap items-center gap-2">
          <button className={on ? "btn" : "btn-primary"} onClick={toggle} disabled={!ready}>{on ? "プッシュ通知をオフにする" : "この端末でプッシュ通知を受け取る"}</button>
          {on && <span className="text-sm text-green-700">この端末はオンです</span>}
        </div>
      ) : (
        <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">このブラウザではプッシュ通知を使えないか、まだ準備中です。iPhone は、先に下の手順でホーム画面に追加してください。</p>
      )}
      {install && <div><button className="btn" onClick={() => install.prompt()}><DownloadIcon size={16} />アプリとしてインストール</button></div>}
      <details className="text-sm text-gray-600">
        <summary className="cursor-pointer font-medium text-gray-700">ホーム画面に追加する方法</summary>
        <ul className="mt-1 list-disc pl-5">
          <li>iPhone(Safari): 共有ボタン →「ホーム画面に追加」。追加したアイコンから開いて、この画面でオンにします(iOS 16.4以降)。</li>
          <li>Android(Chrome): メニュー →「アプリをインストール」または「ホーム画面に追加」。</li>
          <li>PC(Chrome / Edge): アドレスバー右のインストールアイコン、または上のボタン。</li>
        </ul>
      </details>
      {msg && <p className="rounded-md bg-red-50 p-2 text-sm text-red-700">{msg}</p>}
    </section>
  );
}
