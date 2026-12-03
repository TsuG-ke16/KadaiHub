// 画面の読み込み中に出す、骨組み(ページ遷移の待ち時間に、反応していることを見せる)
export function Bar({ w = "w-full", h = "h-4" }: { w?: string; h?: string }) {
  return <div className={`${h} ${w} animate-pulse rounded bg-gray-200`} />;
}

export default function PageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <main className="flex flex-col gap-4" role="status" aria-label="読み込み中">
      <Bar w="w-1/3" h="h-7" />
      <Bar w="w-1/2" />
      <div className="flex flex-col gap-3 pt-2">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="card flex flex-col gap-2">
            <Bar w="w-1/4" h="h-3" />
            <Bar w="w-3/4" />
          </div>
        ))}
      </div>
      <span className="sr-only">読み込み中…</span>
    </main>
  );
}
