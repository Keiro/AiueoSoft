import { parseSave, type KanaRecord, type SaveData } from './progress.ts';

// 記録は公開ページのアドレスごとに保存されるので、別のページや機器へは「ひっこしコード」で移す。
// コードは、記録の JSON を gzip で縮めて、貼りつけやすい文字だけで書いたもの。

const PREFIX = 'AIUEO1-';
const MAX_LENGTH = 200_000;

async function pipe(bytes: Uint8Array<ArrayBuffer>, through: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([bytes]).stream().pipeThrough(through);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export async function exportCode(data: SaveData): Promise<string> {
  const { randomQueue: _queue, lastRandom: _last, kana, ...rest } = data;
  // 書いた時刻までは要らないので、日付だけにして短くする
  const days = Object.fromEntries(Object.entries(kana).map(([c, r]) => [c, { ...r, lastPlayed: r.lastPlayed.slice(0, 10) }]));
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify({ ...rest, kana: days })), new CompressionStream('gzip'));
  const text = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return PREFIX + btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** コードから記録を読む。途中で切れていたり、書きかわっていたりしたら null(gzip の検査でわかる) */
export async function importCode(text: string): Promise<SaveData | null> {
  // メールなどを通すと、途中に改行や空白が入ることがある
  const code = text.replace(/\s+/g, '').match(/AIUEO1-([\w-]+)/)?.[1];
  if (!code || code.length > MAX_LENGTH) return null;
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(await pipe(bytes, new DecompressionStream('gzip')));
    if ((JSON.parse(json) as { version?: unknown }).version !== 1) return null;
    const data = parseSave(json);
    data.kana = Object.fromEntries(Object.entries(data.kana).filter(([c]) => [...c].length === 1));
    return data;
  } catch {
    return null;
  }
}

const mergeRecord = (a: KanaRecord | undefined, b: KanaRecord): KanaRecord =>
  a
    ? {
        plays: Math.max(a.plays, b.plays),
        cleared: a.cleared || b.cleared,
        frees: Math.max(a.frees, b.frees),
        reads: Math.max(a.reads, b.reads),
        misses: Array.from({ length: Math.max(a.misses.length, b.misses.length) }, (_, i) => Math.max(a.misses[i] ?? 0, b.misses[i] ?? 0)),
        lastPlayed: a.lastPlayed > b.lastPlayed ? a.lastPlayed : b.lastPlayed,
      }
    : b;

/**
 * 今の記録に、コードの記録を合わせる。今の記録は減らさない。
 * 足し算ではなく多いほうを取るので、同じコードを2回とりこんでも増えない。設定と名前はコードのものにする。
 */
export function mergeSave(mine: SaveData, theirs: SaveData): SaveData {
  const kana = { ...mine.kana };
  for (const [c, r] of Object.entries(theirs.kana)) kana[c] = mergeRecord(kana[c], r);
  return {
    ...mine,
    script: theirs.script,
    name: theirs.name || mine.name,
    settings: theirs.settings,
    randomRows: theirs.randomRows,
    kana,
    stickers: [...new Set([...mine.stickers, ...theirs.stickers])],
    gems: Math.max(mine.gems, theirs.gems),
  };
}
