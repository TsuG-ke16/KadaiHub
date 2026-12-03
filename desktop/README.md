# KadaiHub Desktop (Windows)

Tauri 2。画面はデプロイ済みのWeb版(`KADAIHUB_URL`)をそのまま表示し、OS連携だけを持つ薄い殻。

| 機能 | 内容 |
|---|---|
| グローバルショートカット | `Ctrl+Alt+K` で表示/非表示(他ソフトと衝突しても起動はする) |
| トレイ常駐 | ×ボタンは非表示にするだけ。トレイから開く・終了 |
| 自動起動 | 初回起動でON(`--hidden`でトレイに隠れて起動)。トレイメニューでOFF可 |
| 多重起動防止 | 2つ目を起動すると既存ウィンドウを前面に出す |
| 外部リンク | 他サイトは既定のブラウザで開く |
| 安全性 | 読み込むWebページにはTauriのAPI権限を与えない(`capabilities/default.json`) |

## ビルド
- ローカル(Windows): `npm install` → `set KADAIHUB_URL=https://あなたのサイト` → `npm run build`
- GitHub Actions: Variables に `KADAIHUB_URL` を登録し、Actions の「Build Windows installer」を実行
  → Artifacts からインストーラー(.exe)を取得
- 開発: Web版を `localhost:3000` で起動して `npm run dev`

初期のインストーラーは署名なしなので、初回にSmartScreenの警告が出ます(「詳細情報→実行」)。
