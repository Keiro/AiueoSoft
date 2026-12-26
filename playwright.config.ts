import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  // 増やしすぎると描画が詰まって、かえって遅くなる(8コアの Mac では 4 が最速)
  workers: process.env.CI ? undefined : 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'line',
  timeout: 20_000,
  use: { baseURL: 'http://localhost:4173/', // 操作の記録は重いので、CI で失敗して再試行するときだけ取る
    trace: 'on-first-retry', screenshot: 'only-on-failure', actionTimeout: 5_000 },
  // dist を配信するので、先に npm run build が必要
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'ipad', testIgnore: 'layout.spec.ts', use: { ...devices['iPad (gen 7) landscape'], viewport: { width: 1080, height: 750 } } },
    { name: 'android', testIgnore: 'layout.spec.ts', use: { ...devices['Pixel 7'] } },
    { name: 'mac', testIgnore: 'all.spec.ts', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 760 } } },
  ],
});
