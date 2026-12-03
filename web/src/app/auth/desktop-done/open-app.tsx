"use client";
import { useEffect } from "react";

export default function OpenApp({ link }: { link: string }) {
  useEffect(() => { location.href = link; }, [link]);
  return (
    <main className="mx-auto mt-24 max-w-sm text-center">
      <div className="card !p-6">
        <div className="text-4xl">✅</div>
        <h1 className="mt-2 text-lg font-bold">ログインできました</h1>
        <p className="mt-1 text-sm text-gray-600">KadaiHub アプリに戻ります。開かない場合は、下のボタンを押してください。このタブは閉じて大丈夫です。</p>
        <a href={link} className="btn-primary mt-4">KadaiHub アプリを開く</a>
      </div>
    </main>
  );
}
