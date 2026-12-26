/** 文字の名前(日本語の声で読ませるので、カタカナで持つ) */
const NAMES =
  'エー ビー シー ディー イー エフ ジー エイチ アイ ジェイ ケー エル エム エヌ オー ピー キュー アール エス ティー ユー ブイ ダブリュー エックス ワイ ゼット'.split(' ');
export const LETTER_NAMES: Record<string, string> = Object.fromEntries(NAMES.map((n, i) => [String.fromCharCode(65 + i), n]));

/** その文字の出てくることば */
export const LETTER_WORDS: Record<string, { word: string; kana: string; pic: string }> = Object.fromEntries(
  `apple アップル 🍎|bus バス 🚌|cat キャット 🐱|dog ドッグ 🐶|egg エッグ 🥚|fish フィッシュ 🐟|grapes グレープス 🍇
  |house ハウス 🏠|ice アイス 🍦|jeans ジーンズ 👖|key キー 🔑|lion ライオン 🦁|moon ムーン 🌙|nose ノーズ 👃
  |orange オレンジ 🍊|penguin ペンギン 🐧|queen クイーン 👸|ribbon リボン 🎀|star スター ⭐|tiger タイガー 🐯
  |umbrella アンブレラ ☂️|violin バイオリン 🎻|watch ウォッチ ⌚|box ボックス 📦|yacht ヨット ⛵|zebra ゼブラ 🦓`
    .split('|')
    .map((line, i) => {
      const [word, kana, pic] = line.trim().split(' ') as [string, string, string];
      return [String.fromCharCode(65 + i), { word, kana, pic }];
    }),
);
