import { NextResponse } from "next/server";

// 最新のデスクトップ版のビルド番号(GitHub Releases のタグ desktop-build-N の N)
export async function GET() {
  const res = await fetch("https://api.github.com/repos/TsuG-ke16/KadaiHub/releases/latest", {
    headers: { Accept: "application/vnd.github+json" },
    next: { revalidate: 600 },
  });
  if (!res.ok) return NextResponse.json({ latest: 0 });
  const { tag_name } = (await res.json()) as { tag_name?: string };
  const n = Number(/^desktop-build-(\d+)$/.exec(tag_name ?? "")?.[1] ?? 0);
  return NextResponse.json({ latest: n });
}
