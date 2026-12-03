import Link from "next/link";

const steps = [
  ["グループを作る / 参加する", "ホームで「グループを作る」を押すと、招待コードが発行されます。友達にコードを伝えると、「招待コードで参加」から同じグループに入れます。"],
  ["課題をアップロードする", "グループのページで「課題をアップロード」を押し、PDF か Word(.docx)を選びます。設問ごとに自動で分けられます。"],
  ["設問を確認して公開する", "分け方がおかしければ、並べ替え・統合・削除・追加で直せます。授業名と提出期限を入れて「この内容で公開」を押すと、グループのみんなに見えます。"],
  ["設問ごとに質問・回答する", "課題を開くと、設問の一覧が出ます。設問を開いて、質問や回答、コメントを書きます。教室が違っても、同じ設問の画面で話せます。"],
  ["終わったら「完了にする」", "課題のページの「完了にする」を押すと、一覧に「完了」と表示されて、自分の進み具合が分かります。"],
];

const faq = [
  ["設問がうまく分かれません", "番号の付け方によっては、自動では分けられません。設問の一覧で「＋設問を追加」を使い、本文をコピーして手で分けてください。Word の自動番号(①②が自動で付くもの)は、文字として読み取れないことがあります。"],
  ["友達に見られたくない課題は?", "グループに入っている人だけが見られます。招待コードを知らない人は、ログインしても中を見られません。コードは信頼できる人にだけ伝えてください。"],
  ["招待コードをもう一度見たい", "グループを作った人(管理者)がグループのページを開くと、上部に表示されます。"],
  ["AIのヒント・答えは?", "今は準備中です。使えるようになると、設問のページにボタンが出ます。ヒントも答えも、ボタンを押したときだけ表示されます。"],
  ["Windowsアプリ版は?", "Windows 版アプリなら、Ctrl+Alt+K で、どの画面の上からでもすぐ開けます。閉じてもタスクトレイに残ります。トレイのアイコンを右クリックすると、完全に終了できます。Web版の画面上部のバナーからダウンロードできます。"],
];

export default function HelpPage() {
  return (
    <main className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">KadaiHub の使い方</h1>
        <p className="text-gray-600">課題を設問ごとに共有して、教室が違う友達にも質問できるアプリです。</p>
      </div>

      <section className="card">
        <h2 className="mb-3 font-bold">はじめかた</h2>
        <ol className="flex flex-col gap-4">
          {steps.map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-indigo-600 text-sm font-bold text-white">{i + 1}</span>
              <div>
                <p className="font-semibold">{t}</p>
                <p className="text-sm text-gray-600">{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">画面の見かた</h2>
        <ul className="flex flex-col gap-2 text-sm text-gray-700">
          <li><b>最新順</b> … 新しくアップロードされた課題が上に並びます(ふだんはこれ)。</li>
          <li><b>授業別</b> … 授業ごとに絞り込めます。</li>
          <li><b>提出期限順</b> … 期限が近い課題から並びます。赤い日付は、まだ期限前です。</li>
          <li><b>コメント 数字</b> … その設問に付いた質問・回答・コメントの数です。</li>
          <li><b>完了・解決済み</b> … あなたが完了にした課題、または解決済みの設問です。</li>
        </ul>
      </section>

      <section className="card">
        <h2 className="mb-3 font-bold">よくある質問</h2>
        <dl className="flex flex-col gap-4">
          {faq.map(([q, a]) => (
            <div key={q}>
              <dt className="font-semibold">Q. {q}</dt>
              <dd className="mt-1 text-sm text-gray-600">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="text-center text-sm"><Link href="/" className="text-indigo-700 underline">ホームに戻る</Link></p>
    </main>
  );
}
