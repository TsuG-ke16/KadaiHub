import Link from "next/link";
import { ChatIcon, ClockIcon, DownloadIcon, FileIcon, UsersIcon } from "./icons";

// ログイン前の紹介ページ。何のサービスかを、最初の画面で伝える
export default function Landing() {
  return (
    <main className="flex flex-col gap-14 py-6">
      <section className="grid items-center gap-8 md:grid-cols-2">
        <div>
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">課題を、設問ごとに。<br />教室が違っても、聞き合える。</h1>
          <p className="mt-4 text-gray-700">KadaiHub は、大学の課題を友達と共有して、分からない設問を質問し合うためのアプリです。PDF や Word をアップロードすると、設問ごとに自動で分けて、設問ごとに質問や回答を書けます。</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/signup" className="btn-primary !px-5 !py-2.5">無料でアカウントを作る</Link>
            <Link href="/login" className="btn !px-5 !py-2.5">ログイン</Link>
          </div>
          <p className="mt-3 text-xs text-gray-500">友達から聞いた招待コードで、グループに参加できます。招待された人だけが、課題を見られます。</p>
        </div>
        <Mock />
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">できること</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {FEATURES.map(({ Icon, title, text }) => (
            <li key={title} className="card flex gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-indigo-50 text-indigo-700"><Icon size={20} /></span>
              <span><b className="block">{title}</b><span className="text-sm text-gray-600">{text}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">使い方は3ステップ</h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-indigo-600 text-sm font-bold text-white">{i + 1}</span>
              <b className="mt-2 block">{s.title}</b>
              <p className="text-sm text-gray-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 !p-6">
        <div>
          <h2 className="flex items-center gap-1.5 font-bold"><DownloadIcon />Windows 用アプリもあります</h2>
          <p className="mt-1 text-sm text-gray-600">Ctrl+Alt+K ですぐ起動でき、閉じてもトレイに常駐して、新しい課題や返信を通知します。スマホでは、ホーム画面に追加すると通知を受け取れます。</p>
        </div>
        <Link href="/signup" className="btn-primary">はじめる</Link>
      </section>
    </main>
  );
}

const FEATURES = [
  { Icon: FileIcon, title: "設問ごとに自動で分割", text: "PDF や Word をアップロードするだけ。「問1」「課題2」「①」などを見分けて、設問ごとに分けます。違っていれば、画面で直せます。" },
  { Icon: ChatIcon, title: "設問ごとに質問・回答", text: "分からない設問の画面で質問すると、友達が答えてくれます。投稿はすぐ反映され、返信があれば通知されます。" },
  { Icon: ClockIcon, title: "提出期限を共有", text: "期限をみんなで共有して、近い課題はホームに表示します。完了にした課題は、一覧から外れます。" },
  { Icon: UsersIcon, title: "招待したメンバーだけ", text: "グループは招待コードで参加します。ログインした、同じグループの人だけが、課題と投稿を見られます。" },
];

const STEPS = [
  { title: "グループを作る", text: "授業やゼミごとに作って、招待コードを友達に伝えます。" },
  { title: "課題をアップロード", text: "PDF か Word を選び、設問の分け方を確認して公開します。" },
  { title: "質問して、解決する", text: "分からない設問で質問し、答えをもらったら完了にします。" },
];

// 設問の画面のイメージ(実際の画面と同じ作りの見本)
function Mock() {
  return (
    <div className="card !p-0 overflow-hidden" aria-hidden>
      <div className="border-b border-gray-200 bg-gray-50 px-4 py-2 text-xs text-gray-500">プログラミング演習 ・ 第5回 課題</div>
      <div className="flex flex-col gap-3 p-4 text-sm">
        <div><b>課題1</b><p className="mt-1 text-gray-600">列挙型 Result(WIN, LOSE, DRAW)を作り、じゃんけんの結果を判定せよ。</p></div>
        <div className="rounded-lg border border-gray-200 p-3"><div className="text-xs text-gray-500">質問 ・ たろう ・ 12/3 18:00</div><p>DRAW の判定がうまくいきません。同じ手のときは == でいいですか？</p></div>
        <div className="rounded-lg border border-gray-200 p-3"><div className="text-xs text-gray-500">回答 ・ さくら ・ 12/3 18:20</div><p>列挙型は == で比べて大丈夫です。先に同じ手かどうかを調べると読みやすいです。</p></div>
        <div className="flex items-center gap-2 text-xs"><span className="rounded bg-green-50 px-1.5 py-0.5 font-medium text-green-700">解決済み</span><span className="text-gray-500">コメント 2</span></div>
      </div>
    </div>
  );
}
