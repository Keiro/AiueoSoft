import { ROWS, rowChars, rowOf, type Script } from '../data/rows.ts';
import { draw, type Rng } from './picker.ts';
import type { Level } from './levels.ts';

export interface Settings {
  level: Level;
  count: 5 | 10;
  randomStep: 'trace' | 'free';
  voice: boolean;
  sound: boolean;
  leftHanded: boolean;
}

export interface KanaRecord {
  /** 書き終えた回数 */
  plays: number;
  cleared: boolean;
  /** 画ごとのつまずき回数 */
  misses: number[];
  lastPlayed: string;
}

export interface SaveData {
  version: 1;
  script: Script;
  name: string;
  settings: Settings;
  kana: Record<string, KanaRecord>;
  stickers: string[];
  randomRows: Record<Script, string[]>;
  randomQueue: Record<string, string[]>;
  lastRandom: string | null;
}

export const KEY = 'aiueo-soft';

export const initialData = (): SaveData => ({
  version: 1,
  script: 'hira',
  name: '',
  settings: {
    level: 'easy',
    count: 5,
    randomStep: 'trace',
    voice: true,
    sound: true,
    leftHanded: false,
  },
  kana: {},
  stickers: [],
  randomRows: { hira: ROWS.map((r) => r.id), kata: ROWS.map((r) => r.id) },
  randomQueue: {},
  lastRandom: null,
});

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const oneOf = <T>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const count = (v: unknown) => (typeof v === 'number' && v > 0 ? Math.floor(v) : 0);

/** 壊れた記録や古い記録でも起動できるよう、項目ごとに確かめて読む。 */
export function parseSave(text: string | null): SaveData {
  const data = initialData();
  let raw: unknown;
  try {
    raw = JSON.parse(text ?? '');
  } catch {
    return data;
  }
  if (!isDict(raw) || raw.version !== 1) return data;

  data.script = oneOf(raw.script, ['hira', 'kata'], data.script);
  if (typeof raw.name === 'string') data.name = raw.name;
  if (isDict(raw.settings)) {
    const s = raw.settings;
    const d = data.settings;
    d.level = oneOf(s.level, ['easy', 'normal', 'strict'], d.level);
    d.count = oneOf(s.count, [5, 10], d.count);
    d.randomStep = oneOf(s.randomStep, ['trace', 'free'], d.randomStep);
    d.voice = oneOf(s.voice, [true, false], d.voice);
    d.sound = oneOf(s.sound, [true, false], d.sound);
    d.leftHanded = oneOf(s.leftHanded, [true, false], d.leftHanded);
  }
  if (isDict(raw.kana)) {
    for (const [char, r] of Object.entries(raw.kana)) {
      if (!isDict(r)) continue;
      data.kana[char] = {
        plays: count(r.plays),
        cleared: r.cleared === true,
        misses: Array.isArray(r.misses) ? Array.from(r.misses, count) : [],
        lastPlayed: typeof r.lastPlayed === 'string' ? r.lastPlayed : '',
      };
    }
  }
  data.stickers = strings(raw.stickers);
  if (isDict(raw.randomRows)) {
    for (const script of ['hira', 'kata'] as const) {
      const ids = strings(raw.randomRows[script]).filter((id) => ROWS.some((r) => r.id === id));
      if (ids.length > 0) data.randomRows[script] = ids;
    }
  }
  if (isDict(raw.randomQueue)) {
    for (const [key, list] of Object.entries(raw.randomQueue)) data.randomQueue[key] = strings(list);
  }
  if (typeof raw.lastRandom === 'string') data.lastRandom = raw.lastRandom;
  return data;
}

export const stickerId = (script: Script, rowId: string) => `${script}-${rowId}`;

const WEAK_RATE = 0.5;
const WEAK_MAX = 10;

export class Store {
  data: SaveData;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;

  constructor(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
    this.storage = storage;
    let text: string | null = null;
    try {
      text = storage?.getItem(KEY) ?? null;
    } catch {
      // 保存が使えない設定でも、記録なしで遊べるようにする
    }
    this.data = parseSave(text);
  }

  save(): void {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      // 容量不足などで保存できなくても、遊びは続ける
    }
  }

  isCleared(char: string): boolean {
    return this.data.kana[char]?.cleared ?? false;
  }

  recordMiss(char: string, stroke: number): void {
    const r = this.record(char);
    for (let i = r.misses.length; i <= stroke; i++) r.misses.push(0);
    r.misses[stroke]!++;
    this.save();
  }

  /** 書けたことを記録し、行がそろって新しくもらえたシールがあれば返す。 */
  recordClear(char: string, now = new Date()): string | null {
    const r = this.record(char);
    r.plays++;
    r.cleared = true;
    r.lastPlayed = now.toISOString();
    let earned: string | null = null;
    const place = rowOf(char);
    if (place) {
      const id = stickerId(place.script, place.row.id);
      const complete = rowChars(place.row, place.script).every((c) => this.isCleared(c));
      if (complete && !this.data.stickers.includes(id)) {
        this.data.stickers.push(id);
        earned = id;
      }
    }
    this.save();
    return earned;
  }

  /** つまずきの多い順に最大10文字。きれいに書けるようになった文字は外れていく。 */
  weakChars(): string[] {
    return Object.entries(this.data.kana)
      .map(([char, r]) => ({
        char,
        rate: r.misses.reduce((a, b) => a + b, 0) / Math.max(1, r.plays),
      }))
      .filter((x) => x.rate >= WEAK_RATE)
      .sort((a, b) => b.rate - a.rate)
      .slice(0, WEAK_MAX)
      .map((x) => x.char);
  }

  drawRandom(rng?: Rng): string[] {
    const { script, randomRows, randomQueue, settings, lastRandom } = this.data;
    const rows = ROWS.filter((r) => randomRows[script].includes(r.id));
    const pool = rows.flatMap((r) => rowChars(r, script));
    const key = `${script}:${rows.map((r) => r.id).join(',')}`;
    const result = draw(pool, settings.count, randomQueue[key], lastRandom, rng);
    // 使っていない範囲の並びは残さない
    this.data.randomQueue = { [key]: result.queue };
    this.data.lastRandom = result.picked.at(-1) ?? null;
    this.save();
    return result.picked;
  }

  /** 練習の記録とシールだけを消す。設定と名前は残す。 */
  clearProgress(): void {
    const fresh = initialData();
    this.data.kana = fresh.kana;
    this.data.stickers = fresh.stickers;
    this.data.randomQueue = fresh.randomQueue;
    this.data.lastRandom = fresh.lastRandom;
    this.save();
  }

  private record(char: string): KanaRecord {
    return (this.data.kana[char] ??= { plays: 0, cleared: false, misses: [], lastPlayed: '' });
  }
}
