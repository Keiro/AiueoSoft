import { describe, expect, test } from 'vitest';
import { centroid, dist, type Point } from '../src/core/geometry.ts';
import { judgeFree } from '../src/core/freeJudge.ts';
import type { Level } from '../src/core/levels.ts';
import { getKana } from '../src/data/kana.ts';
import { anyWay, everyChar, seeded, straight, wobble } from './helpers.ts';

const models = (c: string) => getKana(c).strokes.map((s) => s.points);
const each = <T>(f: (strokes: Point[][], i: number, id: string) => T) =>
  everyChar.flatMap((c) => models(c).map((_, i, all) => f(all, i, `${c}${i + 1}`)));
/** 2本の線の、対応する所どうしの平均の離れぐあい */
const apart = (a: Point[], b: Point[]) =>
  Array.from({ length: 20 }, (_, k) => dist(a[Math.round((k / 19) * (a.length - 1))]!, b[Math.round((k / 19) * (b.length - 1))]!)).reduce((x, y) => x + y) / 20;

describe.each(['gentle', 'easy', 'normal', 'strict'] as const)('%s', (level: Level) => {
  test('お手本どおりなら全画が合格', () => {
    expect(each((m, i, id) => (judgeFree(m[i]!, m, i, level).ok ? '' : id)).filter(Boolean)).toEqual([]);
  });
  test('逆向きは全画が不合格(点と半濁音の丸は向きを問わない)', () => {
    expect(
      each((m, i, id) => (!anyWay(m[i]!) && judgeFree([...m[i]!].reverse(), m, i, level).ok ? id : '')).filter(Boolean),
    ).toEqual([]);
  });
  test('先の画を書いたら不合格(すぐ近くに並ぶ、よく似た画は見分けない)', () => {
    expect(
      each((m, i, id) =>
        m.slice(i + 1).map((s, k) => (apart(s, m[i]!) > 14 && judgeFree(s, m, i, level).ok ? `${id}→${i + k + 2}` : '')),
      )
        .flat()
        .filter(Boolean),
    ).toEqual([]);
  });
});

test('逆向きと順番ちがいは、理由がわかる', () => {
  const san = models('ミ');
  expect(judgeFree(san[2]!, san, 0, 'easy')).toMatchObject({ ok: false, reason: 'order' });
  const ichi = models('ニ');
  expect(judgeFree([...ichi[1]!].reverse(), ichi, 1, 'easy')).toMatchObject({ ok: false, reason: 'reverse' });
});

test('曲がる画を、まっすぐな線で済ませることはできない', () => {
  const at = (id: string) => models(id[0]!)[Number(id[1]) - 1]!;
  for (const id of ['す2', 'の1', 'あ3', 'お2', 'や1', 'を3', 'め2', 'つ1', 'S1', 'C1', 'O1', 'e1'])
    for (const level of ['gentle', 'easy', 'normal'] as const) {
      const m = at(id);
      expect(judgeFree(straight(m), [m], 0, level).ok, `${level} ${id}`).toBe(false);
    }
});

test('半分だけ書いても、合格にはならない', () => {
  for (const level of ['gentle', 'easy', 'normal'] as const)
    expect(
      each((m, i, id) => (m[i]!.length > 40 && judgeFree(m[i]!.slice(0, Math.round(m[i]!.length * 0.5)), m, i, level).ok ? id : '')).filter(Boolean),
    ).toEqual([]);
});

test('途中で指を離したら、続きを待つ。つなげれば合格になる', () => {
  for (const id of ['あ3', 'の1', 'お2', 'し1', 'S1']) {
    const m = models(id[0]!);
    const i = Number(id[1]) - 1;
    const s = m[i]!;
    const half = s.slice(0, Math.round(s.length * 0.5));
    expect(judgeFree(half, m, i, 'easy'), id).toMatchObject({ ok: false, reason: 'partial' });
    expect(judgeFree([...half, ...s.slice(half.length + 3)], m, i, 'easy').ok, id).toBe(true);
  }
});

test('i と j の点は、置いた場所だけを見る', () => {
  const i = models('i');
  const [x, y] = centroid(i[1]!);
  expect(judgeFree([[x + 4, y - 3]], i, 1, 'easy').ok).toBe(true);
  expect(judgeFree([[x, y + 50]], i, 1, 'easy').ok).toBe(false);
});

test('半濁音の丸は、どこから書きはじめても、どちら回りでもよい', () => {
  for (const c of 'ぱぴぷぺぽパピプペポ') {
    const m = models(c);
    const ring = m.at(-1)!.slice(0, -1);
    for (let k = 0; k < 8; k++)
      for (const way of [1, -1]) {
        const from = Math.round((k * ring.length) / 8);
        const drawn = Array.from({ length: ring.length + 1 }, (_, j) => ring[(((way * j + from) % ring.length) + ring.length) % ring.length]!);
        expect(judgeFree(drawn, m, m.length - 1, 'easy').ok, `${c} ${k} ${way}`).toBe(true);
      }
  }
});

test('不合格のときは、お手本からの遠さがわかる(近づいたら小さくなる)', () => {
  const m = models('く');
  const gap = (size: number) => {
    const r = judgeFree(m[0]!.map(([x, y], i): Point => [x + size * Math.sin(i / 6), y + size * Math.cos(i / 6)]), m, 0, 'strict');
    return r.ok ? 0 : r.gap;
  };
  expect(gap(20)).toBeGreaterThan(gap(10));
  expect(gap(10)).toBeGreaterThan(0);
});

test('ゆれた線と、全体に少しずれた線の合格率', () => {
  const rate = (level: Level, size: number, shift: Point) => {
    const rng = seeded(3);
    const r = each((m, i) =>
      Array.from({ length: 2 }, () => {
        const drawn = wobble(m[i]!, size, rng).map(([x, y]): Point => [x + shift[0], y + shift[1]]);
        return judgeFree(drawn, m, i, level, i === 0 ? [0, 0] : shift).ok;
      }),
    ).flat();
    return r.filter(Boolean).length / r.length;
  };
  const table = {
    easy4: rate('easy', 4, [0, 0]),
    easy6shift: rate('easy', 6, [8, 6]),
    normal4: rate('normal', 4, [0, 0]),
    strict3: rate('strict', 3, [0, 0]),
  };
  expect(table.easy4).toBeGreaterThan(0.97);
  expect(table.easy6shift).toBeGreaterThan(0.93);
  expect(table.normal4).toBeGreaterThan(0.95);
  expect(table.strict3).toBeGreaterThan(0.93);
}, 30_000);
