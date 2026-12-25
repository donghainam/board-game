import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BOARD } from '../typhu/engine.js';
import { O } from '../typhu/ve/o.js';
import { NGHI } from '../typhu/ve/nha.js';
import { DUNG } from '../typhu/ve/dung.js';
import { THEMES } from '../typhu/scenes.js';
import { AVATARS } from '../shared/avatars.js';

const BLENDER = 'blender … -P', DUNG3D = readFileSync(new URL('../typhu/ve/dung3d.py', import.meta.url), 'utf8');
const has = (file, how = 'node typhu/ve/xuat.mjs') => assert.ok(existsSync(new URL(`../typhu/hinh/${file}.webp`, import.meta.url)), `thiếu ${file}.webp, chạy: ${how}`);

test('Tỷ Phú: mọi ô trên bàn đều có tranh nguồn và ảnh đã xuất (ô thường thêm tranh lớn cho bảng thông tin)', () => {
  BOARD.forEach((b, i) => {
    const id = b.t === 'event' ? 12 : i; // 3 ô Cơ hội dùng chung một tranh
    assert.equal(typeof O[id], 'function', b.name);
    has(`o/${id}`);
    if (i % 8) has(`o/${id}-to`);
  });
});

test('Tỷ Phú: khu nghỉ 4 mức có đủ ảnh 6 màu, đủ hình đứng, vòng quay, xúc xắc', () => {
  assert.equal(Object.keys(NGHI).length, BOARD.filter((b) => b.t === 'beach').length);
  for (let k = 0; k < 6; k++) Object.keys(NGHI).forEach((n) => has(`nghi/${n}-${k}`));
  // Mỗi hình chỉ một nguồn vẽ: SVG trong dung.js hoặc hàm cùng tên trong dung3d.py (6 mặt xúc xắc do hàm xucxac xuất).
  ['jail', 'travel', 'beach', 'start'].forEach((name) => { assert.ok(DUNG[name], name); assert.ok(!DUNG3D.includes(`\ndef ${name}():`), name); has(`dung/${name}`); });
  ['festival', 'crown', 'hot', 'wheel', 'rim'].forEach((name) => { assert.ok(!DUNG[name], name); assert.ok(DUNG3D.includes(`\ndef ${name}():`), name); has(`dung/${name}`, `${BLENDER} typhu/ve/dung3d.py -- ${name}`); });
  for (let n = 1; n <= 6; n++) has(`dung/x${n}`, `${BLENDER} typhu/ve/dung3d.py -- xucxac`);
});

test('Tỷ Phú: nhân vật nào cũng có nhà riêng đủ 5 cấp × 6 màu và hàm dựng trong nha3d.py', () => {
  const src = readFileSync(new URL('../typhu/ve/nha3d.py', import.meta.url), 'utf8');
  for (const { id: nv } of AVATARS) {
    assert.ok(src.includes(`\ndef ${nv.replaceAll('-', '_')}(cap):`), `${nv} trong nha3d.py`);
    for (let l = 1; l <= 5; l++) for (let k = 0; k < 6; k++) has(`nha/${nv}-${l}-${k}`, `${BLENDER} typhu/ve/nha3d.py -- ${nv}/${l}`);
  }
});

test('Tỷ Phú: mỗi bộ nền có ảnh và một hàm dựng trong nen3d.py', () => {
  const src = readFileSync(new URL('../typhu/ve/nen3d.py', import.meta.url), 'utf8');
  for (const id of Object.keys(THEMES)) { has(`nen/${id}`, `${BLENDER} typhu/ve/nen3d.py -- ${id}`); assert.ok(src.includes(`\ndef ${id}():`), id); }
});

test('Tỷ Phú: pháo hoa Lễ hội có ảnh, số khung và cỡ khung trong CSS khớp với lúc xuất', () => {
  has('dung/phaohoa', `${BLENDER} typhu/ve/dung3d.py -- phaohoa`);
  const css = readFileSync(new URL('../typhu/main.js', import.meta.url), 'utf8');
  const [, cot, hang, giay] = DUNG3D.match(/COT, HANG, CHU_KY = (\d+), (\d+), ([\d.]+)/), [, rong, cao] = DUNG3D.match(/RONG, CAO, PX_ = (\d+), (\d+)/);
  assert.ok(css.includes(`width:${rong}cqw; height:${cao}cqw; overflow:hidden`));
  assert.ok(css.includes(`fwy ${giay}s steps(${hang})`)); assert.ok(css.includes(`fwx ${+(giay / hang).toFixed(3)}s steps(${cot})`.replace(' 0.', ' .'))); assert.ok(css.includes(`.fw img { display:block; width:${cot * 100}%`));
});
