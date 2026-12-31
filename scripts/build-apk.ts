// Fire などの Android タブレット用のアプリ(APK)を作る。Gradle は使わず、Android SDK の道具だけで作る。
//   npm run apk              build/aiueo-soft.apk を作る
//   npm run apk -- install   作って、USB でつないだ端末に入れる
//   DEBUG=1 をつけると、Mac の Chrome(chrome://inspect)から中を見られる版になる
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { build } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const work = join(root, '.cache/apk');
const out = join(root, 'build/aiueo-soft.apk');

async function run(cmd: string, ...args: string[]): Promise<void> {
  try {
    await promisify(execFile)(cmd, args, { cwd: work, maxBuffer: 1 << 26 });
  } catch (e) {
    const { stdout = '', stderr = '', message } = e as Error & { stdout?: string; stderr?: string };
    throw new Error(`${cmd}\n${stdout}${stderr || message}`);
  }
}

const sdk = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, join(homedir(), 'Library/Android/sdk'), '/opt/homebrew/share/android-commandlinetools']
  .find((dir) => dir && existsSync(join(dir, 'build-tools')));
if (!sdk) throw new Error('Android SDK が見つかりません。ANDROID_HOME を設定してください');
/** いちばん新しい版のフォルダ(試験版は除く) */
async function newest(dir: string): Promise<string> {
  const versions = (await readdir(join(sdk!, dir))).filter((name) => /^[\w-]*\d[\d.]*$/.test(name));
  const last = versions.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);
  if (!last) throw new Error(`Android SDK に ${dir} が入っていません`);
  return join(sdk!, dir, last);
}
const tools = await newest('build-tools');
const android = join(await newest('platforms'), 'android.jar');

await rm(work, { recursive: true, force: true });
for (const dir of ['classes', 'dex', 'res/drawable-nodpi', '../../build']) await mkdir(join(work, dir), { recursive: true });

await build({ root, mode: 'app', logLevel: 'warn', build: { outDir: join(work, 'assets/www') } });
await cp(join(root, 'android/res'), join(work, 'res'), { recursive: true });
await cp(join(root, 'public/icons/icon-maskable-512.png'), join(work, 'res/drawable-nodpi/icon.png'));

// 1.4.2 → 10402。版を上げると、端末でも新しい版として扱われる
const { version } = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as { version: string };
const code = version.split('.').reduce((sum, n) => sum * 100 + Number(n), 0);

const id = 'io/github/keiro/aiueosoft';
await run(join(tools, 'aapt2'), 'compile', '--dir', 'res', '-o', 'res.zip');
await run(join(tools, 'aapt2'), 'link', '-I', android, '--manifest', join(root, 'android/AndroidManifest.xml'), '--version-code', String(code), '--version-name', version,
  '-A', 'assets', '--java', 'gen', '-o', 'app.apk', ...(process.env.DEBUG ? ['--debug-mode'] : []), 'res.zip');
await run('javac', '--release', '11', '-encoding', 'utf-8', '-classpath', android, '-d', 'classes', `gen/${id}/R.java`, join(root, `android/src/${id}/MainActivity.java`));
const classes = (await readdir(join(work, 'classes'), { recursive: true })).filter((f) => f.endsWith('.class')).map((f) => join('classes', f));
await run(join(tools, 'd8'), '--release', '--min-api', '28', '--lib', android, '--output', 'dex', ...classes);
await run('zip', '-qj', 'app.apk', 'dex/classes.dex');
await run(join(tools, 'zipalign'), '-f', '4', 'app.apk', out);

// 署名の鍵。同じ鍵で作らないと、入っているアプリに上書きできない
const key = process.env.KEYSTORE ?? join(homedir(), '.android/debug.keystore');
if (!existsSync(key)) throw new Error(`署名の鍵がありません: ${key}`);
await run(join(tools, 'apksigner'), 'sign', '--ks', key, '--ks-pass', `pass:${process.env.KEYSTORE_PASS ?? 'android'}`, out);
console.log(`できました: ${out}`);

if (process.argv[2] === 'install') {
  await run(join(sdk, 'platform-tools/adb'), 'install', '-r', out);
  console.log('端末に入れました');
}
