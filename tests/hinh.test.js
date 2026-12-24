import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as masoi from '../masoi/engine.js';
import { CHARS } from '../loanda/engine.js';
import { CARD } from '../loanda/art.js';
import { buildDeck as uno } from '../sacbai/engine.js';
import { cardSvg } from '../sacbai/art.js';
import { initialBoard } from '../cotuong/engine.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const need = (game, names, how) => { for (const n of new Set(names)) assert.ok(existsSync(new URL(`../${game}/hinh/${n}.webp`, import.meta.url)), `thiếu ${game}/hinh/${n}.webp, chạy: ${how}`); };
const XUAT = (g) => `node typhu/ve/xuat.mjs ${g}`, DUNG = (g) => `blender … -P shared/ve/do3d.py -- ${g}`;

test('Ma Sói: vai nào cũng có hình', () => need('masoi', ['soi', 'dan', ...masoi.SPECIAL], XUAT('masoi')));
test('BANG!: lá nào, nhân vật nào cũng có hình', () => {
  need('loanda', Object.keys(CARD), 'blender … -P loanda/ve/la.py');
  need('loanda', Object.keys(CHARS).map((c) => `nv-${c}`), 'blender … -P loanda/ve/nhanvat.py');
});
test('Mặt bàn dựng 3D: đủ ảnh, đúng khung; bàn BANG! không đè lên lá bài nào', () => {
  const how = 'blender … -P shared/ve/ban3d.py', ban = read('loanda/index.html').match(/\.rt-felt \{[^}]*hinh\/([\w-]+)\.webp/)[1];
  need('covua', ['ban'], how); need('loanda', [ban], how);
  assert.ok(!Object.hasOwn(CARD, ban), `${ban}.webp là hình lá bài`);
  const src = read('shared/ve/ban3d.py');
  for (const f of ['shared/bia/ban.webp', 'covua/hinh/ban.webp', `loanda/hinh/${ban}.webp`]) assert.ok(src.includes(`chup('${f}'`), `${f} không có trong ban3d.py`);
});
test('Exploding Kittens: lá nào cũng có hình', () => need('bomxit', read('bomxit/main.js').match(/const NAME = \{([^}]+)\}/)[1].match(/\w+(?=: ')/g), XUAT('bomxit')));
test('UNO: lá nào cũng có hình, mã lá lạ thì không vẽ', () => {
  need('sacbai', uno().map(({ c, v }) => cardSvg(c, v).match(/hinh\/(\w+)\.webp/)[1]), XUAT('sacbai'));
  assert.equal(cardSvg('r', '"><img onerror=x>'), '');
});
test('Cờ tướng, Dò mìn, Xếp khối, Xếp gạch: đủ ảnh dựng 3D', () => {
  need('cotuong', ['ban', ...initialBoard().filter(Boolean)], DUNG('cotuong'));
  need('domin', [...(read('domin/index.html') + read('domin/main.js')).matchAll(/hinh\/(\w+)\.webp/g)].map((m) => m[1]).concat('min', 'lacco'), DUNG('domin'));
  need('xepkhoi', ['o', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6'], DUNG('xepkhoi'));
  need('xepgach', ['gach'], DUNG('xepgach'));
});
