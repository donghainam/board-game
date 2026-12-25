import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { coverSvg } from '../shared/covers.js';
import { BIA } from '../shared/ve/bia.js';

test('trang chủ: 21 game, mã không trùng, thư mục có thật và đủ tranh bìa', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const games = [...html.matchAll(/href: '(\w+)\/', (code|bia): '(\w+)'/g)].map((m) => ({ dir: m[1], phong: m[2] === 'code', code: m[3] }));
  assert.equal(games.length, 21);
  const bia3d = readFileSync(new URL('../shared/ve/bia3d.py', import.meta.url), 'utf8'); // bìa dựng bằng Blender
  assert.equal(new Set(games.map((g) => g.code)).size, 21);
  for (const { dir, phong, code } of games) {
    assert.ok(!!BIA[code] !== bia3d.includes(`shot('${code}'`), `bìa ${code} phải có đúng một nguồn vẽ`); // hai nguồn thì lệnh xuất này đè mất ảnh của lệnh kia
    assert.ok(existsSync(new URL(coverSvg(code).match(/src="([^"?]+)/)[1])), `thiếu bìa ${code}, chạy: node typhu/ve/xuat.mjs bia (V, N: shared/ve/bia3d.py)`);
    assert.ok(existsSync(new URL(`../${dir}/index.html`, import.meta.url)), dir);
    assert.ok(existsSync(new URL(`../${dir}/main.js`, import.meta.url)), dir);
    if (phong) assert.match(readFileSync(new URL(`../${dir}/main.js`, import.meta.url), 'utf8'), new RegExp(`gameCode: '${code}'`));
  }
});

test('mặt bàn đánh bài: ảnh trong cards.css có thật', () => {
  const css = readFileSync(new URL('../shared/cards.css', import.meta.url), 'utf8');
  assert.ok(existsSync(new URL('../shared/' + css.match(/\.rt-felt \{[^}]*url\(([^?)]+)/)[1], import.meta.url)));
});

test('gửi link qua Zalo, Messenger: trang nào cũng có tên, mô tả khớp trang chủ và ảnh xem trước; không có og:url', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), home = read('index.html');
  const games = [...home.matchAll(/name: '([^']+)', desc: '([^']+)', ppl: '[^']+', href: '(\w+)\/', (?:code|bia): '(\w+)'/g)].map(([, name, desc, dir, id]) => [`${dir}/index.html`, name, desc, id]);
  assert.equal(games.length, 21);
  for (const [page, name, desc, id] of [['index.html', 'Board Game Hội Bạn', null, 'trangchu'], ...games]) {
    const html = page === 'index.html' ? home : read(page), og = (k) => html.match(new RegExp(`<meta property="og:${k}" content="([^"]*)">`))?.[1];
    assert.equal(og('title'), name, page);
    if (desc) assert.equal(og('description'), desc, `${page}: mô tả phải giống trong GROUPS của index.html`); else assert.ok(og('description'));
    assert.equal(og('image'), `https://donghainam.github.io/board-game/shared/bia/xem-truoc/${id}.jpg`, page); // phải là địa chỉ đầy đủ
    assert.ok(existsSync(new URL(`../shared/bia/xem-truoc/${id}.jpg`, import.meta.url)), `thiếu ảnh ${id}.jpg, chạy: node typhu/ve/xuat.mjs xem`);
    assert.equal(og('url'), undefined, `${page}: og:url làm Facebook gom mọi link mời về một trang, rơi mất ?phong=`);
  }
});
