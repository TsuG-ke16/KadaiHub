// セクションの共通部品。見出しは必ずカードの「外・上」に置き、カードは白地の面だけにする
export default function Section({ title, action, className = "", children }: { title: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="section-title">{title}</h2>
        {action}
      </div>
      <div className={`card ${className}`}>{children}</div>
    </section>
  );
}
