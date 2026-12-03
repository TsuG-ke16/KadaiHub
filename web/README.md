# KadaiHub Web

Next.js + Supabase。仕様は `../docs/SPEC.md`。

## セットアップ
1. Supabase でプロジェクトを作り、SQL Editor で `../supabase/migrations/0001_init.sql` を実行
2. `.env.example` を `.env.local` にコピーして値を入れる
3. `npm install && npm run dev` → http://localhost:3000
4. テスト: `npm test`(設問分割ルール)

## 構成
- `src/lib/split/` 設問分割(ルール)。PDF/Wordの文字抽出はブラウザ側(`extract.ts`)
- `src/app/api/ai/` ヒント/答え。サーバー側のAPIキーで呼び、設問ごとにキャッシュ、1日の回数制限あり
- `src/proxy.ts` 未ログインは /login へ
