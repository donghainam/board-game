import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const files = readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory() && !/^(\..*|tests|docs|node_modules)$/.test(d.name))
  .flatMap((d) => readdirSync(new URL(d.name + '/', root)).map((f) => `${d.name}/${f}`)).concat('index.html').filter((f) => /\.(html|js|css)$/.test(f));

test('không trang nào tải script, css, font từ trang khác: bên đó chậm là game trắng màn hình', () => {
  assert.ok(files.length > 100);
  for (const f of files) {
    const s = readFileSync(new URL(f, root), 'utf8');
    assert.doesNotMatch(s, /<script[^>]+src=["']https?:|<link[^>]+href=["']https?:|(from|import)\s*\(?\s*["']https?:|url\(["']?https?:/, `${f}: chép thư viện vào shared/lib/ rồi dùng từ đó`);
    for (const [, src] of s.matchAll(/<script[^>]+src=["']([^"'?]+)/g)) assert.ok(existsSync(new URL(src, new URL(f, root))), `${f}: thiếu ${src}`);
  }
});

test('mã QR vào phòng: thư viện trong shared/lib chạy được', async () => {
  const { qrcode } = await import('../shared/lib/qrcode-2.0.4.js'), qr = qrcode(0, 'M');
  qr.addData('https://donghainam.github.io/board-game/sacbai/?phong=SABCD');
  qr.make();
  assert.match(qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true }), /^<svg/);
});
