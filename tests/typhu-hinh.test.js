import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { BOARD, HOT_X } from '../typhu/engine.js';
import { O } from '../typhu/ve/o.js';
import { ANH } from '../typhu/anh.js';
import { THEMES } from '../typhu/scenes.js';
import { AVATARS } from '../shared/avatars.js';

const BLENDER = 'blender … -P', DUNG3D = readFileSync(new URL('../typhu/ve/dung3d.py', import.meta.url), 'utf8');
const has = (file, how = 'node typhu/ve/xuat.mjs') => assert.ok(existsSync(new URL(`../typhu/hinh/${file}.webp`, import.meta.url)), `thiếu ${file}.webp, chạy: ${how}`);

test('Tỷ Phú: 4 ô góc vẽ SVG, 26 ô còn lại có tranh nhỏ dựng 3D, tranh lớn 3D hoặc ảnh chụp có ghi nguồn', () => {
  const src = readFileSync(new URL('../typhu/ve/o3d.py', import.meta.url), 'utf8'), co3d = Object.fromEntries([...src.match(/O3D = \{([^}]+)\}/)[1].matchAll(/(\d+): (\w+)/g)].map((m) => [m[1], m[2]]));
  BOARD.forEach((b, i) => {
    const id = b.t === 'event' ? 12 : i; // 3 ô Cơ hội dùng chung một tranh
    if (i % 8 === 0) { assert.equal(typeof O[id], 'function', b.name); has(`o/${id}`); return; }
    assert.ok(src.includes(`\ndef ${co3d[id]}():`), b.name); assert.ok(!O[id], b.name);
    for (const f of [`o/${id}`, `o/${id}-to`]) has(f, `${BLENDER} typhu/ve/o3d.py -- ${co3d[id]}`);
  });
  for (const [i, [tacGia, giayPhep, trang]] of Object.entries(ANH)) { // giấy phép buộc ghi tác giả; chỉ dùng ảnh cho phép sửa và dùng lại
    assert.ok(BOARD[i].g || BOARD[i].t === 'beach', i); assert.ok(tacGia, i);
    assert.match(giayPhep, /^(CC0|CC BY(-SA)? \d\.\d|phạm vi công cộng)$/, i); assert.match(trang, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/, i);
  }
});

test('Tỷ Phú: khu nghỉ 4 mức có đủ ảnh 6 màu, đủ hình đứng, vòng quay, xúc xắc', () => {
  for (let n = 1; n <= BOARD.filter((b) => b.t === 'beach').length; n++) for (let k = 0; k < 6; k++) for (const quay of ['', '-p']) has(`nghi/${n}-${k}${quay}`, `${BLENDER} typhu/ve/nghi3d.py -- ${n}`);
  ['jail', 'travel', 'beach', 'start', 'festival', 'crown', 'hot', 'wheel', 'rim'].forEach((name) => { assert.ok(DUNG3D.includes(`\ndef ${name}():`), name); has(`dung/${name}`, `${BLENDER} typhu/ve/dung3d.py -- ${name}`); });
  has('dung/hot-p', `${BLENDER} typhu/ve/dung3d.py -- hot`); // cổng tăng giá cho cạnh 2, 4
  assert.equal(Number(DUNG3D.match(/^HE_SO = (\d+)/m)[1]), HOT_X, 'số trên cổng ô tăng giá, sửa HE_SO rồi xuất lại dung/hot');
  for (let n = 1; n <= 6; n++) has(`dung/x${n}`, `${BLENDER} typhu/ve/dung3d.py -- xucxac`); // 6 mặt xúc xắc do hàm xucxac xuất
});

test('Tỷ Phú: nhân vật nào cũng có nhà riêng đủ 5 cấp × 6 màu × 2 hướng cổng và hàm dựng trong nha3d.py', () => {
  const src = readFileSync(new URL('../typhu/ve/nha3d.py', import.meta.url), 'utf8');
  for (const { id: nv } of AVATARS) {
    assert.ok(src.includes(`\ndef ${nv.replaceAll('-', '_')}(cap):`), `${nv} trong nha3d.py`);
    for (let l = 1; l <= 5; l++) for (let k = 0; k < 6; k++) for (const quay of ['', '-p']) has(`nha/${nv}-${l}-${k}${quay}`, `${BLENDER} typhu/ve/nha3d.py -- ${nv}/${l}`);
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
