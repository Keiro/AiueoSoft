# ゆびで あいうえお

ひらがなとカタカナの書き順を、画面を指でなぞって覚えるソフトです。幼稚園〜小学校低学年向けで、iPad・Android・Mac で動きます。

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
| `npm run icons` | アイコンを変えるとき |

## 公開

`main` に push すると、GitHub Actions がテストを行います。リポジトリが非公開の間は、公開はしません。

公開するときは、次の順に設定します。

1. Settings → General → Danger Zone でリポジトリを Public にする
2. Settings → Pages → Source を「GitHub Actions」にする
3. Actions →「テストと公開」→ Run workflow を押す(以後は push のたびに自動で公開)

## 使っているデータ

- 書き順データ: [KanjiVG](https://kanjivg.tagaini.net/) © Ulrich Apel、[CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。画ごとの線を取り出して加工しています。`data/` と `src/data/strokes.json` は同じ条件で提供します([詳細](data/LICENSE))。
- フォント: M PLUS Rounded 1c、[SIL Open Font License 1.1](src/assets/fonts/OFL.txt)。使う文字だけを抜き出しています。
