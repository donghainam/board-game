import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const BASE = 'https://x.test/board-game/', ROOT = new URL('../', import.meta.url);
const read = (f) => readFileSync(new URL(f, ROOT), 'utf8');

// Chạy sw.js với trình duyệt giả; online: có mạng hay không.
function boot() {
  const on = {}, kept = new Map(), env = { online: true };
  const ctx = vm.createContext({ URL, Response, location: new URL('sw.js', BASE), skipWaiting() {}, addEventListener: (t, f) => { on[t] = f; },
    Request: class { constructor(url) { this.url = url; } },
    fetch: async (r) => { if (!env.online) throw new TypeError('mất mạng'); return 'mạng ' + r.url; },
    caches: { open: async () => ({ addAll: async (l) => { if (!env.online) throw new TypeError('mất mạng'); l.forEach((r) => kept.set(r.url, 'lưu ' + r.url)); } }), match: async (u) => kept.get(u) } });
  vm.runInContext(read('sw.js'), ctx);
  const ask = async (path, mode = 'no-cors', method = 'GET') => {
    let out; const wait = [];
    on.fetch({ request: { url: new URL(path, BASE).href, mode, method }, respondWith: (p) => { out = p; }, waitUntil: (p) => wait.push(p) });
    const r = await out; await Promise.all(wait);
    return r;
  };
  return { env, kept, ask, install: () => { let p; on.install({ waitUntil: (x) => { p = x; } }); return p; } };
}

test('bản lưu đủ mọi file trang chủ, Gom thú, Xếp khối cần, và file nào cũng có thật', async () => {
  const sw = boot(); await sw.install();
  const kept = new Set([...sw.kept.keys()].map((u) => u.slice(BASE.length)));
  for (const f of kept) assert.ok(existsSync(new URL(f || 'index.html', ROOT)), `${f} không có trong repo`);
  const need = new Set(), todo = ['', 'gomthu/', 'xepkhoi/'];
  while (todo.length) {
    const f = todo.pop(); if (need.has(f)) continue; need.add(f);
    if (!/(^|\/|\.js)$/.test(f)) continue;
    const src = read(/(^|\/)$/.test(f) ? f + 'index.html' : f), at = new URL(f, BASE);
    const links = [...src.matchAll(/(?:\bfrom |\bimport )'(\.[^']+)'|<link rel="stylesheet" href="([^"]+)"|<script[^>]* src="([^"]+)"/g)].map((m) => m[1] || m[2] || m[3]);
    todo.push(...links.map((l) => new URL(l, at).href.slice(BASE.length).split('?')[0]));
  }
  for (const d of ['noithu/hinh', 'xepkhoi/hinh', 'shared/bia']) readdirSync(new URL(d, ROOT)).filter((f) => f.endsWith('.webp') && f !== 'ban.webp').forEach((f) => need.add(`${d}/${f}`));
  const ids = [...read('shared/avatars.js').matchAll(/^ {2}\['([a-z-]+)', '/gm)].map((m) => m[1]);
  read('index.html').match(/\[([\d, ]+)\]\.map\(\(i\) => `<span class="ava-chibi">/)[1].split(',').forEach((i) => need.add(`shared/nhanvat/${ids[+i]}-dau.webp`));
  assert.ok(need.size > 60);
  assert.deepEqual([...need].filter((f) => !kept.has(f)), [], 'thiếu trong FILES của sw.js');
});

test('có mạng thì luôn lấy bản mới; mất mạng thì dùng bản lưu, game cần phòng thì báo mất mạng', async () => {
  const sw = boot(); await sw.install();
  assert.equal(await sw.ask('gomthu/', 'navigate'), `mạng ${BASE}gomthu/`);
  assert.equal(await sw.ask('typhu/main.js'), undefined, 'file không lưu thì không đụng vào');
  sw.env.online = false;
  assert.equal(await sw.ask('gomthu/', 'navigate'), `lưu ${BASE}gomthu/`);
  assert.equal(await sw.ask('gomthu/main.js?v=99'), `lưu ${BASE}gomthu/main.js`, 'bỏ qua ?v=');
  const lost = await sw.ask('typhu/?phong=PABCD', 'navigate');
  assert.match(await lost.text(), /Mất mạng[\s\S]*href="https:\/\/x\.test\/board-game\/"/);
  assert.equal(await sw.ask('shared/ui.css', 'no-cors', 'POST'), undefined);
});

test('lưu hỏng thì lần mở sau lưu lại được', async () => {
  const sw = boot(); sw.env.online = false;
  await assert.rejects(sw.install());
  sw.env.online = true;
  await sw.ask('xepkhoi/', 'navigate');
  assert.ok(sw.kept.size > 60);
});

test('manifest: biểu tượng có thật, đúng cỡ', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const { src, sizes } of m.icons) assert.equal(readFileSync(new URL(src, ROOT)).readUInt32BE(16) + 'x' + readFileSync(new URL(src, ROOT)).readUInt32BE(20), sizes);
  assert.match(read('index.html'), /rel="manifest" href="manifest\.webmanifest"/);
});
