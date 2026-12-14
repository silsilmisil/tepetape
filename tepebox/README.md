# TepeBox v0.2.0（惑星版）

## 置き方（いまの TepeTape のリポジトリに入れる）
1. この `tepebox` フォルダを、リポジトリのいちばん上（index.html や firebase-config.js がある場所）にそのまま入れる
   ```
   tepetape/
     index.html        ← TepeTape
     game.js
     firebase-config.js  ← これを TepeBox も使う（コピー不要）
     tepebox/          ← ここに追加
       index.html
       game.js
       world.js
       planet.js
       bgm.mp3
   ```
2. コミットして push（ファイルはまとめて1回で）
3. `https://silsilmisil.github.io/tepetape/tepebox/` で開ける

## Firestore のルールを更新する（1回だけ）
Firebase コンソール → Firestore Database → 「ルール」タブ →
`firestore.rules` の中身を まるごと貼りつけて「公開」。
（TepeTape の部分はそのまま入っているので、今までのテープも動きます）

## 新しく Firebase を作らなくていい理由
TepeTape と同じプロジェクトの中に、`worlds` という別の置き場所を作って使っています。

## Firebase の設定が読めないとき
「この端末の中だけに保存します（ためし用）」と出て、同じブラウザの中だけで動きます。

## v0.2.0 で変わったところ
- 新しく `planet.js` が増えました（アップロードを忘れずに）
- Firestore のルールが少し変わりました。`firestore.rules` を もう一度 貼りつけて「公開」してください
- v0.1.0 で かくした声も消えません（星のどこかに クリスタルとして出てきます）
