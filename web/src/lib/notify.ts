// 通知を出す共通処理。デスクトップ版はアプリ側(Rust)のトースト通知、ブラウザ版はWeb標準の通知を使う
type Internals = { invoke: (cmd: string, args: Record<string, unknown>) => Promise<unknown> };

export const LIVE_KEY = "kadaihub-live"; // 端末ごとの設定: "all" | "mine" | "off"
export type LiveMode = "all" | "mine" | "off";
export const getLiveMode = (): LiveMode => (localStorage.getItem(LIVE_KEY) as LiveMode | null) ?? "mine";

export function showNotification(title: string, body: string, tag?: string) {
  const internals = (window as unknown as { __TAURI_INTERNALS__?: Internals }).__TAURI_INTERNALS__;
  if (internals) {
    internals.invoke("notify", { title, body }).catch(() => {});
    return;
  }
  if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(title, { body, tag, icon: "/icons/icon-192.png" });
}
