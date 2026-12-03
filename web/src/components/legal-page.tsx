export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-xs text-gray-500">最終更新日: {updated}</p>
      <div className="mt-4 flex flex-col gap-5 text-sm leading-7 text-gray-800 [&_h2]:mb-1 [&_h2]:text-base [&_h2]:font-bold [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
    </main>
  );
}
