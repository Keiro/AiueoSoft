import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  // どの場所に置いても動くよう、相対パスで書き出す(GitHub Pages では /AiueoSoft/ になる)
  base: './',
  build: { target: ['safari16.4', 'chrome111'] },
  test: { include: ['tests/**/*.test.ts'] },
  // Android アプリ(npm run apk)は全部のファイルを中に持つので、オフライン用の保存はいらない
  plugins: mode === 'app' ? [] : [
    VitePWA({
      registerType: 'autoUpdate',
      // 新しい版が届いても、書いている途中で画面を読み込み直さない(次に開いたときに変わる)
      injectRegister: 'script-defer',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,svg,png,bin}'], maximumFileSizeToCacheInBytes: 4 * 1024 * 1024, cleanupOutdatedCaches: true },
      manifest: {
        id: './',
        name: 'ゆびで あいうえお',
        short_name: 'あいうえお',
        description: 'ひらがな・カタカナ・アルファベット・漢字の書き順を、指でなぞって覚えるソフト',
        lang: 'ja',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#cdebfa',
        theme_color: '#cdebfa',
        categories: ['education', 'kids'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
}));
