"use client";
import { useEffect } from "react";
import { detectDesktop } from "@/lib/desktop";

// ブラウザ版で Service Worker を登録する(アプリとしてのインストールとプッシュ通知に必要)。デスクトップ版では不要
export default function PwaRegister() {
  useEffect(() => {
    if (detectDesktop() || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
