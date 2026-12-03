"use client";
import { useEffect } from "react";
import { CheckIcon } from "@/components/icons";

export default function OpenApp({ link }: { link: string }) {
  useEffect(() => { location.href = link; }, [link]);
  return (
    <main className="mx-auto mt-24 max-w-sm text-center">
      <div className="card !p-6">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-green-50 text-green-700"><CheckIcon size={26} /></span>
        <h1 className="mt-3 text-lg font-bold">ログインできました</h1>
        <p className="mt-1 text-sm text-gray-600">KadaiHub アプリに戻ります。開かない場合は、下のボタンを押してください。このタブは閉じて大丈夫です。</p>
        <a href={link} className="btn-primary mt-4">KadaiHub アプリを開く</a>
      </div>
    </main>
  );
}
