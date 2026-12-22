import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { BOARD } from '../typhu/engine.js';
import { O } from '../typhu/ve/o.js';
import { NHA, NGHI } from '../typhu/ve/nha.js';
import { DUNG } from '../typhu/ve/dung.js';
import { THEMES } from '../typhu/scenes.js';

const has = (file) => assert.ok(existsSync(new URL(`../typhu/hinh/${file}.webp`, import.meta.url)), `thiếu ${file}.webp, chạy: node typhu/ve/xuat.mjs`);

test('Tỷ Phú: mọi ô trên bàn đều có tranh nguồn và ảnh đã xuất (ô thường thêm tranh lớn cho bảng thông tin)', () => {
  BOARD.forEach((b, i) => {
    const id = b.t === 'event' ? 12 : i; // 3 ô Cơ hội dùng chung một tranh
    assert.equal(typeof O[id], 'function', b.name);
    has(`o/${id}`);
    if (i % 8) has(`o/${id}-to`);
  });
});

test('Tỷ Phú: nhà 5 cấp và khu nghỉ 4 mức có đủ ảnh 6 màu, đủ hình đứng và vòng quay', () => {
  assert.deepEqual([Object.keys(NHA).length, Object.keys(NGHI).length], [5, BOARD.filter((b) => b.t === 'beach').length]);
  for (let k = 0; k < 6; k++) { Object.keys(NHA).forEach((l) => has(`nha/${l}-${k}`)); Object.keys(NGHI).forEach((n) => has(`nghi/${n}-${k}`)); }
  ['jail', 'festival', 'travel', 'beach', 'crown', 'hot', 'start', 'wheel', 'rim'].forEach((name) => { assert.ok(DUNG[name], name); has(`dung/${name}`); });
});

test('Tỷ Phú: mỗi bộ nền có đủ 3 ảnh (cảnh, chân bàn, giữa bàn)', () => {
  for (const id of Object.keys(THEMES)) ['canh', 'chan', 'giua'].forEach((part) => has(`nen/${id}-${part}`));
});
