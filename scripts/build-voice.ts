// 読みあげの声を作る。言葉を足したら data/voice.json に読みを書いて実行する。読みか声の設定が変わった分だけを合成する。
// 日本語: VOICEVOX:ずんだもん。先に docker run --rm -p 127.0.0.1:50021:50021 voicevox/voicevox_engine:cpu-latest
// 英語: Kokoro-82M。英語を変えるときだけ npm install --prefix .cache/kokoro kokoro-js
// ほかに ffmpeg が要る。
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { voiceScript } from '../src/audio/script.ts';
import { EN, hashOf, isEnglish, JA, LOUD, readings } from './voice-recipe.ts';

const ENGINE = 'http://127.0.0.1:50021';

const root = new URL('../', import.meta.url);
const dir = new URL('src/assets/voice/', root);
const cache = new URL('.cache/voice/', root);
const read = <T>(url: URL, none: T): T => (existsSync(url) ? (JSON.parse(readFileSync(url, 'utf8')) as T) : none);

const packs = voiceScript();
const texts = Object.values(packs).flat();
const unread = texts.filter((t) => !isEnglish(t) && !readings[t]);
if (unread.length) throw new Error(`data/voice.json に読みがありません: ${unread.join(' / ')}`);

type Index = Record<string, [pack: string, from: number, length: number]>;
const oldIndex = read<Index>(new URL('index.json', dir), {});
const oldMade = read<Record<string, string>>(new URL('made.json', dir), {});
const oldPacks = new Map<string, Buffer>();
const oldPack = (name: string) => oldPacks.get(name) ?? oldPacks.set(name, readFileSync(new URL(`${name}.bin`, dir))).get(name)!;

const FRAME = 240; // 10ミリ秒
function powers(x: Float32Array): number[] {
  const out: number[] = [];
  for (let s = 0; s + FRAME <= x.length; s += FRAME) out.push(x.subarray(s, s + FRAME).reduce((a, v) => a + v * v, 0) / FRAME);
  return out;
}

/** 前後の無音を切る。日本語は、無音にも小さな雑音があって「が」の出だしと見分けられないので、切らずに短く合成する */
function trim(x: Float32Array, quiet: number): Float32Array {
  const power = powers(x);
  const floor = Math.max(...power) * quiet;
  return x.slice(Math.max(0, power.findIndex((p) => p > floor) - 2) * FRAME, (power.findLastIndex((p) => p > floor) + 3) * FRAME);
}

/** 大きさをそろえ、両端を「プツッ」と鳴らないようになめらかにする */
function level(x: Float32Array): Float32Array {
  const power = powers(x);
  const loud = power.filter((p) => p > Math.max(...power) * 0.01);
  const peak = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  const gain = Math.min(LOUD / Math.sqrt(loud.reduce((a, b) => a + b, 0) / loud.length), 0.9 / peak);
  return x.map((v, i) => v * gain * Math.min(1, (i + 1) / (FRAME / 2), (x.length - i) / FRAME));
}

/** rate を実際より大きく渡すと、その分だけ速く高く鳴る */
const toMp3 = (x: Float32Array, rate: number) =>
  new Promise<Buffer>((done, fail) => {
    const p = spawn('ffmpeg', ['-loglevel', 'error', '-f', 'f32le', '-ar', String(Math.round(rate)), '-ac', '1', '-i', '-', '-ar', '24000', '-b:a', '48k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], { stdio: ['pipe', 'pipe', 'inherit'] });
    const out: Buffer[] = [];
    p.stdout.on('data', (b: Buffer) => out.push(b));
    p.on('error', fail).on('close', (code) => (code ? fail(new Error(`ffmpeg: ${code}`)) : done(Buffer.concat(out))));
    p.stdin.end(Buffer.from(x.buffer, x.byteOffset, x.byteLength));
  });

async function post(path: string, body?: unknown): Promise<Response> {
  const res = await fetch(ENGINE + path, { method: 'POST', signal: AbortSignal.timeout(60_000), headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
  return res;
}

async function japanese(text: string): Promise<Buffer> {
  const query = {
    accent_phrases: await (await post(`/accent_phrases?speaker=${JA.speaker}&is_kana=true&text=${encodeURIComponent(readings[text]!)}`)).json(),
    speedScale: JA.speed / JA.raise, pitchScale: JA.pitch, intonationScale: JA.intonation, volumeScale: 1,
    prePhonemeLength: JA.before, postPhonemeLength: JA.after, outputSamplingRate: 24000, outputStereo: false,
  };
  const wav = Buffer.from(await (await post(`/synthesis?speaker=${JA.speaker}`, query)).arrayBuffer());
  const pcm = wav.subarray(44);
  return toMp3(level(Float32Array.from({ length: pcm.length >> 1 }, (_, i) => pcm.readInt16LE(i * 2) / 32768)), 24000 * JA.raise);
}

let kokoro: { generate(text: string, o: object): Promise<{ audio: Float32Array; sampling_rate: number }> } | undefined;
async function english(text: string): Promise<Buffer> {
  if (!kokoro) {
    const at = createRequire(new URL('.cache/kokoro/package.json', root)).resolve('kokoro-js');
    const { KokoroTTS } = await import(pathToFileURL(at).href);
    kokoro = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
  }
  const { audio, sampling_rate } = await kokoro!.generate(text, EN); // 24000Hz
  return toMp3(level(trim(audio, EN.quiet)), sampling_rate);
}

const clips = new Map<string, Buffer>();
const todo: string[] = [];
mkdirSync(cache, { recursive: true });
for (const text of texts) {
  const saved = new URL(`${hashOf(text)}.mp3`, cache);
  if (oldMade[text] === hashOf(text)) {
    const [pack, from, length] = oldIndex[text]!;
    clips.set(text, oldPack(pack).subarray(from, from + length));
  } else if (existsSync(saved)) clips.set(text, readFileSync(saved));
  else todo.push(text);
}
console.log(`全部で ${texts.length}、作るのは ${todo.length}`);
const work = async (list: string[], make: (text: string) => Promise<Buffer>) => {
  for (let text; (text = list.shift()); ) {
    const clip = await make(text);
    writeFileSync(new URL(`${hashOf(text)}.mp3`, cache), clip);
    clips.set(text, clip);
    if (clips.size % 50 === 0) console.log(`${clips.size} / ${texts.length}`);
  }
};
const ja = todo.filter((t) => !isEnglish(t));
const en = todo.filter(isEnglish);
await Promise.all([work(en, english), ...[1, 2, 3, 4].map(() => work(ja, japanese))]);

const index: Index = {};
mkdirSync(dir, { recursive: true });
for (const [pack, list] of Object.entries(packs)) {
  let from = 0;
  for (const text of list) {
    index[text] = [pack, from, clips.get(text)!.length];
    from += clips.get(text)!.length;
  }
  writeFileSync(new URL(`${pack}.bin`, dir), Buffer.concat(list.map((t) => clips.get(t)!)));
  console.log(`${pack}: ${list.length}個 ${(from / 1024).toFixed(0)} KB`);
}
writeFileSync(new URL('index.json', dir), JSON.stringify(index) + '\n');
writeFileSync(new URL('made.json', dir), JSON.stringify(Object.fromEntries(texts.map((t) => [t, hashOf(t)])), null, 1) + '\n');
