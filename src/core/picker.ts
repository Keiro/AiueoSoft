export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * 混ぜた並びから count 文字を取り出す。範囲をひととおり出し終えるまで同じ文字は出ない。
 * queue の末尾は「前回最後に出した文字」ではなく、これから出す残り。last と続けて同じ文字は出さない。
 */
export function draw(
  pool: readonly string[],
  count: number,
  queue: readonly string[] = [],
  last: string | null = null,
  rng: Rng = Math.random,
): { picked: string[]; queue: string[] } {
  let rest = queue.filter((c) => pool.includes(c));
  const picked: string[] = [];
  let prev = last;
  while (picked.length < count && pool.length > 0) {
    if (rest.length === 0) rest = shuffle(pool, rng);
    if (rest[0] === prev && rest.length > 1) [rest[0], rest[1]] = [rest[1]!, rest[0]!];
    prev = rest.shift()!;
    picked.push(prev);
  }
  return { picked, queue: rest };
}
