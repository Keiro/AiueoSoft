import { KANJI_ROWS } from './kanji.ts';

// ひよこが話す言葉のすべて。吹き出しに出し、声でも読む。
// 言葉を足したり変えたりしたら、data/voice.json に読みを書いて npm run voice で声を作る。

/** 画面を開いたときや、書く前後のひとこと */
export const TALK = {
  home: 'ゆびで かこう！',
  whichRow: 'どの ぎょうに する？',
  whichOne: 'どれに する？',
  whereFrom: 'どこから だす？',
  book: 'シールちょう',
  finished: 'できたね！',
  watch: 'よく みててね',
  yourTurn: 'さあ かいてみよう',
  yourself: 'じぶんで かいてみよう',
  lastStroke: 'さいごの 1かく だよ！',
  howToRead: 'なんて よむかな？',
  pushToHear: 'おすと よんでくれるよ',
  readThis: 'これは なんて よむ？',
  whichKanji: 'どの かんじかな？',
  right: 'せいかい！',
  again: 'もういちど えらんでね',
  readWell: 'よく よめたね！',
  wellDone: 'よく できました',
  /** 「なぞる」で書けて、「じぶんで」が選べるようになったとき */
  opened: 'じぶんでも できるよ！',
} as const;

/** まだ「なぞる」で書けていない文字で、「じぶんで」に進もうとしたとき */
export const LOCKED: [string, string] = ['まずは なぞって みよう！', 'かけたら じぶんで だよ'];
export const NO_WEAK = ['にがてな もじは', 'いまは ないよ！'];
export const NO_NAME = ['おうちの ひとに', 'なまえを いれて もらってね'];

export const TROUBLE = {
  start: 'ここから だよ',
  reverse: 'はんたいむき だよ',
  order: 'さきに こっちだよ',
  lost: 'せんの うえを ゆっくりね',
  shape: 'もういちど かいてみよう',
  more: 'つづきを かいてね',
};
export const DIRECTION = {
  dot: 'ちょんと てんを うとう',
  round: 'ぐるっと かこう',
  right: 'ひだりから みぎへ',
  left: 'みぎから ひだりへ',
  up: 'したから うえへ',
  down: 'うえから したへ',
  slant: 'ななめ したへ',
};

export const PRAISE = ['よく できました', 'すごい！', 'じょうず！', 'やったね！', 'きれいに かけたね'];
/** 「じぶんで」の途中、1画書けるたびのひとこと */
export const GOING = ['いいね！', 'その ちょうし！', 'じょうず！', 'ばっちり！'];

/** 「じぶんで」で書けたときの大きなほめ言葉 */
export const SHOUT = ['すごーい！', 'てんさい！', 'だいせいこう！', 'さいこう！', 'かっこいい！', 'ブラボー！'];
export const PERFECT = ['パーフェクト！', 'かんぺき！', 'はなまる！', 'おみごと！'];
export const MADE_IT = 'できたー！';
export const PROUD = ['じぶんで かけたね！', 'きらきらの じ だね！', 'みんなに みせたいね！', 'びっくり！ じょうず！', 'もじ はかせ だね！'];
export const FIRST = ['はじめて かけたね！', 'また ひとつ ふえたね！'];
export const NEVER_GIVE_UP = ['あきらめなくて えらい！', 'なんども がんばったね！', 'がんばって かっこいい！'];

export const BETTER = ['さっきより じょうずだよ！', 'どんどん うまく なってる！'];
export const NEAR = ['おしい！ あと ちょっと！', 'いい せん いってる！'];
export const TRY = ['ナイス チャレンジ！', 'だいじょうぶ、できるよ！', 'その ちょうせん、すごい！'];
export const HINT = { start: 'ここから だよ', lost: 'もう いっかい いこう！', reverse: 'むきを かえて みよう', order: 'さきに こっちだよ', shape: 'もう いっかい いこう！' };
export const HELPING: [string, string] = ['ひよこも てつだうよ！', 'うすい せんを なぞってね'];

export const strokeLine = (n: number): string => `${n}かくめ だよ`;
/** 漢字の「よむ」と「よみかた クイズ」で、ちがう漢字を選んだとき */
export const notThis = (say: string): string => `「${say}」は これじゃ ないよ`;
export const thatIs = (say: string): string => `それは「${say}」`;

/** 「つづけて書けた」とほめる回数。声を作っておける数にとどめる */
export const STREAKS: readonly number[] = [3, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
export const streakLine = (n: number): string => `${n}かい れんぞく！`;

/** 「じぶんで」で書けたとき、ほめ言葉の下に出す。シールではなく、文字そのものに目が向く言葉にする */
export const CURIOUS = ['じを かくの たのしいね！', 'この じを さがして みよう！', 'おてほんと くらべて みよう！', 'だれかに よんで もらおう！'];
/** ことばに使う文字のときだけ加える(「を」や小さい字では、答えが見つけにくい) */
export const WHICH_WORD = 'この じの つく ことばは？';

/** シールを見せるときの言葉。もらえたことより、できるようになったことを伝える */
export const AWARD = {
  friend: 'ぜんぶ なぞれたね！',
  treasure: 'ぜんぶ じぶんで かけたね！',
  milestone: (chars: number): string => `じぶんで ${chars}もじ かけるように なったね！`,
};

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** ひよこが話すことのある言葉を、数字や漢字の読みが入るものまで、すべて並べる */
export const allTalk = (): string[] => [
  ...new Set([
    ...Object.values(TALK), ...LOCKED, ...NO_WEAK, ...NO_NAME, ...Object.values(TROUBLE), ...Object.values(DIRECTION),
    ...PRAISE, ...GOING, ...SHOUT, ...PERFECT, MADE_IT, ...PROUD, ...FIRST, ...NEVER_GIVE_UP,
    ...BETTER, ...NEAR, ...TRY, ...Object.values(HINT), ...HELPING,
    ...upTo(8).map(strokeLine), // いちばん画の多い文字が8画
    ...STREAKS.map(streakLine),
    ...CURIOUS, WHICH_WORD,
    AWARD.friend, AWARD.treasure, ...upTo(10).map((n) => AWARD.milestone(n * 10)),
    ...KANJI_ROWS.flatMap((r) => r.items.flatMap((k) => [notThis(k.say), thatIs(k.say)])),
  ]),
];
