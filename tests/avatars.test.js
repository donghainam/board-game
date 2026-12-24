import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { AVATARS, AVATAR_COLORS, isAvatar, avatarFor, avatarSvg } from '../shared/avatars.js';
import { NGUOI } from '../shared/ve/nguoi.js';

test('nhân vật: 12 kiểu, id không trùng; id lạ hoặc thiếu thì lấy theo số ghế (giữ quân cờ cũ)', () => {
  assert.equal(AVATARS.length, 12);
  assert.equal(new Set(AVATARS.map((a) => a.id)).size, 12);
  assert.deepEqual(AVATARS.slice(0, 6).map((a) => a.id), ['toc-ngan', 'mu-luoi-trai', 'bui-toc', 'non-la', 'toc-dai', 'kinh-can']);
  assert.equal(avatarFor('non-la', 0), 'non-la');
  assert.equal(avatarFor(undefined, 3), 'non-la');
  assert.equal(avatarFor('<script>', 13), 'mu-luoi-trai');
  assert.equal(isAvatar('__proto__'), false);
  assert.ok(!avatarSvg('<img onerror=x>').includes('<img'), 'chỉ ghép ảnh cố định');
});

test('nhân vật: đủ nguồn vẽ và ảnh cho màu riêng, 6 màu Tỷ Phú (cả người + mặt), màu vàng Cá Ngựa (mặt)', () => {
  const nguoi3d = readFileSync(new URL('../shared/ve/nguoi3d.py', import.meta.url), 'utf8'); // nhân vật dựng bằng Blender
  for (const { id } of AVATARS) assert.ok(!!NGUOI[id] !== nguoi3d.includes(`f"${id}{part}`), `${id} phải có đúng một nguồn vẽ`); // hai nguồn thì lệnh xuất này đè mất ảnh của lệnh kia
  const has = (id, opt) => { const url = avatarSvg(id, opt).match(/href="([^"?]+)/)[1]; assert.ok(existsSync(new URL(url)), `thiếu ${url}, chạy: node typhu/ve/xuat.mjs nguoi (Nón lá: shared/ve/nguoi3d.py)`); };
  for (const { id } of AVATARS) for (const c of [undefined, ...AVATAR_COLORS.keys()]) { has(id, { head: true, c }); if (c !== 6) has(id, { c }); }
});

test('nhân vật: màu áo trong ảnh trùng màu người chơi của Cờ Tỷ Phú và Cờ cá ngựa', () => {
  const css = (file, v, n) => { const s = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'); return Array.from({ length: n }, (_, k) => s.match(new RegExp(`--${v}${k}:(#\\w+)`))[1]); };
  assert.deepEqual(css('typhu/main.js', 'p', 6), AVATAR_COLORS.slice(0, 6));
  assert.deepEqual(css('cangua/index.html', 'c', 4), [0, 2, 6, 1].map((k) => AVATAR_COLORS[k])); // = AVA_C trong cangua/board.js
});
