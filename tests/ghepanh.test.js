import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { LEVELS, IMAGES, NONE, start, apply, viewFor, forceSkip, deal, drop, turn, pieceAt, boardSize, outline } from '../ghepanh/engine.js';

const NOW = 1_000_000;
const game = (ids = ['A', 'B', 'C'], config = { level: 0, img: 0 }) => start(ids, { config }, NOW);
const one = (i, x, y, rot = 0) => ({ x, y, rot, ps: [i] }); // cụm 1 mảnh, x/y là độ lệch so với chỗ đúng

test('5 mức khó, mức cuối trên 1024 mảnh; đủ ảnh và ảnh nhỏ', () => {
  assert.deepEqual(LEVELS.map((l) => l.n * boardSize(l.n).h), [12, 48, 108, 108, 1200]);
  assert.deepEqual(LEVELS.map((l) => !!l.spin), [false, false, false, true, false]);
  const dir = new URL('../ghepanh/anh/', import.meta.url);
  const photos = readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).map((f) => f.replace(/\.\w+$/, ''));
  assert.deepEqual(IMAGES.map((i) => i.file).sort(), photos.sort()); // chép ảnh vào mà quên thêm tên (hoặc ngược lại) thì báo
  for (const { file } of IMAGES) for (const f of [file, file + '-nho']) assert.ok(existsSync(new URL(`${f}.webp`, dir)), `thiếu ${f}, chạy: node typhu/ve/xuat.mjs ghepanh`);
});

test('cài đặt lạ từ bộ nhớ cũ không làm hỏng ván', () => {
  for (const config of [null, { level: 99, img: -3 }, { level: 'x', img: 'y' }]) {
    const s = start(['A'], { config }, NOW);
    assert.ok(LEVELS[s.level] && IMAGES[s.img]);
  }
});

test('cùng hạt giống thì mọi máy nhận cùng kiểu cắt, cùng cách xáo; mọi mảnh nằm trong khay', () => {
  LEVELS.forEach((l, level) => {
    const a = deal(level, 42);
    assert.deepEqual(a, deal(level, 42));
    assert.notDeepEqual(a.tray, deal(level, 43).tray);
    const { w, h } = boardSize(l.n);
    assert.equal(w * 4, h * 3); // khung 3×4
    assert.deepEqual(a.tray.map((g) => g.ps[0]).sort((x, y) => x - y), Array.from({ length: w * h }, (_, i) => i));
    assert.equal(a.tray.some((g) => g.rot), !!l.spin);
  });
});

test('thả sát mảnh hàng xóm thì dính, thả xa hoặc cạnh mảnh sai thì không', () => {
  const gs = [one(0, 0, 0), one(1, 3, 3), one(5, 2, 2)]; // lưới 4×4: 0 kề 1, 1 kề 5
  assert.equal(drop(gs, 1, 0.3, 0, 4).length, 3);
  const near = drop([one(0, 0, 0), one(1, 3, 3)], 1, 0.15, -0.1, 4);
  assert.equal(near.length, 1);
  assert.deepEqual([...near[0].ps].sort(), [0, 1]);
  assert.deepEqual([near[0].x, near[0].y], [0, 0]); // khớp thẳng vào chỗ, không lệch
  assert.equal(drop([one(0, 0, 0), one(5, 3, 3)], 1, 0, 0, 4).length, 2); // chéo nhau, không phải hàng xóm
  assert.equal(drop([one(3, 0, 0), one(4, 3, 3)], 1, 0, 0, 4).length, 2); // cuối hàng 1 và đầu hàng 2
});

test('đường cắt giữa hai mảnh kề nhau trùng khít; mép ngoài ảnh thẳng', () => {
  const cut = deal(1, 9), n = 6, nums = (d) => d.match(/-?[\d.]+/g).map(Number);
  // Mảnh 7 ở giữa: 4 cạnh đều có ngàm, mỗi cạnh 4 đoạn cong = 12 điểm. Cạnh phải (đi xuôi) phải trùng cạnh trái mảnh 8 (đi ngược).
  const pts = (i) => { const a = nums(outline(i, n, cut)); return a.flatMap((_, k) => (k % 2 ? [] : [[a[k], a[k + 1]]])); };
  const right7 = pts(7).slice(12, 25), left8 = pts(8).slice(36, 49).reverse();
  right7.forEach(([x, y], k) => { assert.ok(Math.abs(x - 1 - left8[k][0]) < 1e-3 && Math.abs(y - left8[k][1]) < 1e-3); });
  assert.match(outline(0, n, cut), /^M0 0L1 0C.*L0 0Z$/);
});

test('một lần thả nối được nhiều cụm; cụm to nằm dưới mảnh lẻ', () => {
  const gs = drop([one(0, 0, 0), one(2, 0, 0), one(9, 1, 1), one(1, 3, 3)], 3, 0.05, 0, 4);
  assert.equal(gs.length, 2);
  assert.equal(gs[0].ps.length, 3);
});

test('kéo không ra khỏi khung', () => {
  const [g] = drop([one(0, 1, 1)], 0, -50, 999, 6);
  assert.equal(g.x, 0);
  assert.equal(g.y, 7);
});

test('xoay: mảnh sai chiều không dính, xoay đúng chiều thì dính', () => {
  let gs = drop([one(0, 0, 0), one(1, 3, 3, 3)], 1, 0, 0, 4);
  assert.equal(gs.length, 2);
  gs = turn(gs, gs.findIndex((g) => g.ps[0] === 1), 4);
  assert.equal(gs.length, 1);
  assert.equal(turn(gs, 0, 4), gs); // cụm đã dính thì không xoay
});

test('chạm trúng mảnh nằm trên cùng', () => {
  const gs = [one(0, 1, 1), one(1, 0.2, 1.2)];
  assert.equal(pieceAt(gs, 1.5, 1.5, 4), 1);
  assert.equal(pieceAt(gs, 1.1, 1.1, 4), 0);
  assert.equal(pieceAt(gs, 4, 7, 4), -1);
});

test('lấy hết 1200 mảnh từ khay lên đúng chỗ thì còn đúng một cụm, nằm khít khung', () => {
  let gs = [];
  for (const g of deal(4, 7).tray) gs = drop([...gs, g], gs.length, 0.05, -0.05, 30);
  assert.equal(gs.length, 1);
  assert.equal(new Set(gs[0].ps).size, 1200);
  assert.ok(Math.abs(gs[0].x) < 1e-9 && Math.abs(gs[0].y) < 1e-9);
});

test('xếp hạng: người đầu xong thì ván chưa hết, hết khi không còn ai đang ghép', () => {
  let s = game();
  const t = s.startAt;
  assert.equal(apply(s, 'A', { type: 'done' }, t - 1).ok, false); // còn đang xem ảnh
  assert.equal(apply(s, 'X', { type: 'done' }, t).ok, false);
  assert.equal(apply(s, 'A', { type: 'hack' }, t).ok, false);
  assert.equal(apply(s, 'A', null, t).ok, false);
  s = apply(s, 'B', { type: 'done' }, t + 5000).state;
  assert.equal(s.winner, null);
  assert.deepEqual(viewFor(s, 'A').waitingOn, ['A', 'C']);
  assert.deepEqual(apply(s, 'B', { type: 'done' }, t + 9000).state.done, s.done); // gửi lại không đổi giờ
  s = apply(s, 'A', { type: 'done' }, t + 8000).state;
  s = apply(s, 'C', { type: 'quit' }, t + 9000).state;
  assert.equal(s.winner, 'B');
  assert.deepEqual(s.done, [{ id: 'B', ms: 5000 }, { id: 'A', ms: 8000 }]);
  assert.deepEqual(s.quit, ['C']);
  assert.equal(s.points, undefined);
});

test('ai cũng bỏ cuộc thì không ai có điểm; bỏ qua người offline kết thúc được ván', () => {
  let s = game(['A', 'B']);
  s = apply(s, 'A', { type: 'quit' }, NOW).state; // bỏ cuộc được cả khi đang xem ảnh
  assert.equal(apply(s, 'A', { type: 'done' }, s.startAt).ok, false);
  const end = forceSkip(s, ['B']);
  assert.equal(end.winner, NONE);
  assert.deepEqual(end.points, {});
  const t = apply(game(['A', 'B']), 'A', { type: 'done' }, s.startAt).state;
  assert.equal(forceSkip(t, ['B', 'A']).winner, 'A');
});

test('người vào giữa ván phải chờ ván sau', () => {
  assert.equal(viewFor(game(), 'X'), null);
});
