import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AVATARS, isAvatar, avatarFor, avatarSvg } from '../shared/avatars.js';

test('nhân vật chibi: 12 kiểu, id không trùng; id lạ hoặc thiếu thì lấy theo số ghế (giữ quân cờ cũ)', () => {
  assert.equal(AVATARS.length, 12);
  assert.equal(new Set(AVATARS.map((a) => a.id)).size, 12);
  assert.deepEqual(AVATARS.slice(0, 6).map((a) => a.id), ['toc-ngan', 'mu-luoi-trai', 'bui-toc', 'non-la', 'toc-dai', 'kinh-can']);
  assert.equal(avatarFor('non-la', 0), 'non-la');
  assert.equal(avatarFor(undefined, 3), 'non-la');
  assert.equal(avatarFor('<script>', 13), 'mu-luoi-trai');
  assert.equal(isAvatar('__proto__'), false);
  assert.ok(!avatarSvg('<img onerror=x>').includes('<img'), 'chỉ ghép SVG cố định');
});
