# ゆびで あいうえお

ひらがな・カタカナ・アルファベット・漢字の書き順を、画面を指でなぞって覚えるソフトです。幼稚園〜小学校低学年向けで、iPad・Android・Mac で動きます。

![ホーム画面](docs/images/home.png)

- [説明書](docs/manual.md): 入れかた、使いかた、設定
- [設計書](docs/design.md): しくみ、判定の方法、テスト

## 開発

Node.js 24 を使います(`nvm use`)。

```sh
npm ci
npm run dev        # 開発用サーバー。同じ Wi-Fi の iPad などからも開ける
npm test           # 単体テスト
npm run build      # dist/ に書き出し
npm run e2e        # 画面のテスト(先に build が必要。初回は npx playwright install chromium webkit)
```

| コマンド | 使うとき |
|---|---|
| `npm run data` | `data/` の書き順データを変えたとき |
| `npm run font` | 画面の文言に新しい文字が増えたとき(忘れると単体テストが知らせる) |
| `npm run voice` | ひよこの言葉や、漢字・シールの名前を変えたとき(忘れると単体テストが知らせる)。先に `data/voice.json` に読みを書く。VOICEVOX と ffmpeg が必要([詳細](docs/design.md#11-音)) |
| `npm run icons` | アイコンを変えるとき |
| `npm run apk` | Fire などに入れるアプリを作るとき(下の説明) |

## Fire タブレットのアプリにする

同じソースをそのまま入れた Android アプリ(Fire OS 7 / Android 9 以上)を作ります。通信はせず、許可も何も求めません。JDK と Android SDK(build-tools・platforms・platform-tools)が必要です。

```sh
npm run apk              # build/aiueo-soft.apk を作る
npm run apk -- install   # 作って、USB でつないだ端末に入れる(端末の USB デバッグをオンに)
```

- ソフトを変えたら、もう一度入れ直せば上書きされます。練習の記録は残ります。
- 署名には `~/.android/debug.keystore` を使います。別の鍵で作ると上書きできず、いちど消してから入れ直すことになります(記録も消えます)。

## 公開

公開ページ: https://keiro.github.io/AiueoSoft/

`main` に push すると、GitHub Actions がテストのあと GitHub Pages に公開します。リポジトリを非公開にしている間は、テストだけを行います。

## 使っているデータ

- 書き順データ(ひらがな・カタカナ・漢字): [KanjiVG](https://kanjivg.tagaini.net/) © Ulrich Apel、[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。画ごとの線を取り出して加工しています。`data/` と `src/data/strokes.json` は同じ条件で提供します([詳細](data/LICENSE))。
- アルファベットの線(`data/alphabet.json`)は、このソフト用に作ったものです。
- 日本語の声: [VOICEVOX:ずんだもん](https://voicevox.hiroshiba.jp/)。声の高さを変えています。英語の声: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)(Apache License 2.0)。音声ファイルを使うときの条件は[こちら](src/assets/voice/LICENSE)。
- フォント: M PLUS Rounded 1c、[SIL Open Font License 1.1](src/assets/fonts/OFL.txt)。使う文字だけを抜き出しています。
