import test from 'node:test';
import assert from 'node:assert/strict';
import { cardSvg } from '../sacbai/art.js';
import { buildDeck } from '../sacbai/engine.js';

test('Sắc Bài: mọi lá trong bộ đều có hình, các lá khác nhau thì hình khác nhau', () => {
  const deck = buildDeck();
  const pics = new Map(deck.map((c) => [c.c + c.v, cardSvg(c.c, c.v)]));
  assert.equal(new Set(pics.values()).size, pics.size);
  for (const [k, svg] of pics) assert.doesNotMatch(svg, /undefined|NaN/, k);
});
