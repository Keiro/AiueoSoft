import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** ひよこの声(ずんだもん)。ゆっくり合成して raise 倍の速さで鳴らすと、高さと響きが一緒に上がり、体の小さい声になる */
export const JA = { speaker: 3, raise: 1.18, speed: 0.95, pitch: 0.02, intonation: 1.15, before: 0.03, after: 0.06 };
/** quiet: 前後の、これより小さい所を無音とみなして切る(いちばん大きい所との比) */
export const EN = { voice: 'af_heart', speed: 0.85, quiet: 3e-5 };
/** 声のある所の、大きさの平均 */
export const LOUD = 0.12;

const table = JSON.parse(readFileSync(new URL('../data/voice.json', import.meta.url), 'utf8')) as Record<string, Record<string, string>>;
/** 言葉 → 読みとアクセント(VOICEVOX の記法。' の直前まで高く読み、/ で区切り、、で間をあける) */
export const readings: Record<string, string> = Object.assign({}, ...Object.values(table));
export const isEnglish = (text: string): boolean => /^[A-Za-z]/.test(text);

/** 読みと声の設定から決まる印。変わっていたら、声を作り直す */
export const hashOf = (text: string): string =>
  createHash('sha256').update(JSON.stringify([LOUD, isEnglish(text) ? [text, EN] : [readings[text], JA]])).digest('hex').slice(0, 12);
