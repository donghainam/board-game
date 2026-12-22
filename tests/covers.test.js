import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { hasCover } from '../shared/covers.js';

test('trang chủ: 16 game, mã không trùng, thư mục có thật và đủ tranh bìa', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const games = [...html.matchAll(/href: '(\w+)\/', code: '(\w)'/g)].map((m) => ({ dir: m[1], code: m[2] }));
  assert.equal(games.length, 16);
  assert.equal(new Set(games.map((g) => g.code)).size, 16);
  for (const { dir, code } of games) {
    assert.ok(hasCover(code), code);
    assert.ok(existsSync(new URL(`../${dir}/index.html`, import.meta.url)), dir);
    assert.match(readFileSync(new URL(`../${dir}/main.js`, import.meta.url), 'utf8'), new RegExp(`gameCode: '${code}'`));
  }
});
