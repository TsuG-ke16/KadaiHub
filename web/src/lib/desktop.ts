// デスクトップ版(Tauriの殻)の中で動いているかの判定。サーバー描画時は true 扱い(=表示しない)で、ちらつきを防ぐ。
export const noopSubscribe = () => () => {};

export function detectDesktop(): boolean {
  const w = window as unknown as Record<string, unknown>;
  return !!w.__KADAIHUB_DESKTOP__ || !!w.__TAURI_INTERNALS__;
}

export function isWindowsBrowser(): boolean {
  return /Windows/i.test(navigator.userAgent);
}

// 常に最新のインストーラーを指すリンク(GitHub Releases の最新版)
export const DESKTOP_DOWNLOAD_URL =
  "https://github.com/TsuG-ke16/KadaiHub/releases/latest/download/KadaiHub-setup.exe";
