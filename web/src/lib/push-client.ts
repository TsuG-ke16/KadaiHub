// ブラウザ側のWeb Push(PWA通知)。デスクトップ版では使わない(トースト通知があるため)
import { getLiveMode, type LiveMode } from "./notify";

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
export const pushSupported = () => typeof navigator !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

function keyToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

async function save(sub: PushSubscription, mode: LiveMode) {
  const res = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON(), mode }) });
  if (!res.ok) throw new Error("登録に失敗しました");
}

export async function enablePush() {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("通知が許可されませんでした。ブラウザの設定を確認してください。");
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(VAPID_PUBLIC_KEY) }));
  await save(sub, getLiveMode());
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await fetch("/api/push/subscribe", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
  await sub.unsubscribe();
}

// 通知の範囲(すべて/自分に関係/オフ)を変えたとき、購読側にも反映する
export async function syncPushMode(mode: LiveMode) {
  const sub = await currentSubscription();
  if (sub) await save(sub, mode).catch(() => {});
}

// 投稿・課題を作った直後に呼ぶ。サーバーが他のメンバーへプッシュを送る(失敗しても投稿には影響しない)
export function announce(kind: "post" | "assignment", id: string) {
  fetch("/api/push/notify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, id }) }).catch(() => {});
}
