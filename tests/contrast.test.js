import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Tương phản theo WCAG: chữ thường cần từ 4,5:1.
const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ok = (chu, nen, ten) => assert.ok(ratio(chu, nen) >= 4.5, `${ten}: ${chu} trên ${nen} chỉ ${ratio(chu, nen).toFixed(2)}:1`);

test('cách tính: đen trên trắng 21:1, xám #767676 trên trắng vừa đủ 4,54:1', () => {
  assert.equal(ratio('#000000', '#ffffff'), 21);
  assert.equal(ratio('#767676', '#ffffff').toFixed(2), '4.54');
});

test('chữ chính, chữ phụ, chữ trên nút chính đủ đậm ở cả nền sáng lẫn nền tối', () => {
  const themes = [...read('shared/ui.css').matchAll(/:root[^{]*\{([^}]*--muted[^}]*)\}/g)].map((m) => Object.fromEntries([...m[1].matchAll(/--([\w-]+):\s*(#[0-9a-f]{3,6})\b/g)].map(([, k, v]) => [k, v.length === 4 ? '#' + [...v.slice(1)].map((c) => c + c).join('') : v])));
  assert.equal(themes.length, 3); // sáng, tối theo máy, tối do chọn
  themes.forEach((c, i) => {
    for (const nen of ['bg', 'surface', 'surface-2']) for (const chu of ['text', 'muted']) ok(c[chu], c[nen], `bộ màu ${i + 1}, --${chu} trên --${nen}`);
    ok(c['accent-text'], c.accent, `bộ màu ${i + 1}, nút chính`);
  });
});

test('Gom thú: chữ trắng trên 4 nút trợ giúp đủ đậm', () => {
  const icons = [...read('gomthu/main.js').match(/const ICONS = \{(.*)\};/)[1].matchAll(/'([^']+)', '(#[0-9a-f]{6})'/g)];
  assert.equal(icons.length, 4);
  for (const [, ten, mau] of icons) ok('#ffffff', mau, ten);
});
