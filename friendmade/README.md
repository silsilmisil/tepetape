# Friendmade Mimeri（試作 v0.3.0）

## 置き方
1. このフォルダを TepeTape のリポジトリに `friendmade/` という名前で置く
   → `https://silsilmisil.github.io/tepetape/friendmade/`
2. Firebase は TepeTape と同じプロジェクト（`../firebase-config.js` を読む）
3. Firebase コンソール → Firestore → ルール に、同梱の `firestore.rules` を**まるごと貼りかえて公開**
   （TepeTape・TepeBox・Heyjack・They make my world のルールはそのまま。`friendmade` を足したもの）

Firebase の設定が読めないときは、ブラウザの中だけに保存して動く（ひとりで試す用）。

## URL
- プレイヤー（横）：`…/friendmade/` → 名前を入れて はじめる
- 友だち（縦）：メニュー（≡）の募集リンク `…/friendmade/?join=コード`
  - 同じ端末・同じブラウザで開き直すと、自分のミメリを編集できる
  - 設定タブ →「別の人の名前で新しく作る」でテスト用に何人でも作れる

## 操作（画面には出していない）
- PC：矢印キー / WASD、スペース（持ち上げる・下ろす・遊びの中のボタン）。クリックで歩く・敵を撃つ・みかんを渡す
- スマホ：左半分ドラッグで歩く、右下の丸ボタン

## 流れ
- 島にミメリがいないうちは、最初に「ミメリを制作してもらいましょう。」（QR・コード・URL）
- タイトルの「コード」欄から、友だちもミメリ作成画面に入れる
- ミメリのそばで SPACE（頭の上にマーク）→ 0.6秒かけて持ち上げる。抱えると早足になる
- 抱えて歩くと、向かう方向にやりたいことがあれば ミメリ自身が点滅（近いほど速い）。左下に「まだやれてないこと ×N」
- 遊び場で SPACE → 下ろす →「!」→ 持ち場へ → 黄色い所（プレイヤー）・青い所（ほかに必要な人）
- ほかの人が必要なミメリは、ふきだしに 名前やグループ名が出る。同じ遊び（他の人が必要）を登録しているミメリは自分で集まる
- 遊びの中盤、操作したあとに 紐（声）か 手紙が勝手に出る。出す前に そのミメリがキラッと光る → 返事（20文字）
- 遊び終わり → コイン → ジェスチャー（近づいて0.5秒まってから）
- 島のふちの雲で SPACE → コインが足りれば エリアが広がる（3・5・7・9枚）
  - 北：岩山（ロッククライミング）／東：海（水浴び）／西：都会（大人な会合）／南：荒れ地（RPGバトル・巨人）
- BGM はドライブ中だけ止まる

## ミメリ作成
- 招待状 → 名前 → 関係性（複数選択可）→ 見た目 → 一番やりたいこと（他の人は必要？）→ アクティビティ中のメッセージ（うわさ掲示板も見られる）
- 「‹ もどる」で前の画面へ
- 招待状の下の小さな「今までのミメリの編集」（テスト用）

## 注意（試作なので）
- ミメリの更新を守る key はデータの中にあるので、本気で守るものではない
- 遊んだ記録・コイン・広げたエリアは プレイヤーの端末に保存

## アンケート（右下の「おわる」）
- 回答は Firebase の `fm_survey` に保存される。**`answers.html` を開くと一覧**（CSVコピーもできる）
  → `https://silsilmisil.github.io/tepetape/friendmade/answers.html`
- Googleドライブ（スプレッドシート）にも送りたいとき：
  1. Googleドライブで新しいスプレッドシートを作る → 拡張機能 → Apps Script
  2. 下のコードを貼って保存 → デプロイ → 新しいデプロイ → 種類「ウェブアプリ」、アクセスできるユーザー「全員」→ デプロイ
  3. 出てきたURLを `firebase-config.js` の最後に `window.SURVEY_URL="（URL）";` と1行足す
```js
function doPost(e){
  const d=JSON.parse(e.postData.contents);
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow([d.at,d.world,d.code,d.mimeri,d.text]);
  return ContentService.createTextOutput("ok");
}
```
