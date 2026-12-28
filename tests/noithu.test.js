import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LEVELS, THU, NONE, start, apply, viewFor, forceSkip, deal, mix, fall, turnDir, link, hint } from '../noithu/engine.js';

const NOW = 1_000_000;
// Bàn vẽ bằng chữ, đã kể cả viền trống: '.' là ô trống
const parse = (...rows) => ({ W: rows[0].length, cells: rows.join('').split('').map((c) => (c === '.' ? 0 : c.charCodeAt(0) - 64)) });
const at = (b, x, y) => y * b.W + x;
const count = (cells) => cells.reduce((m, c) => (c && (m[c] = (m[c] || 0) + 1), m), {});

test('các mức đúng cỡ đã chốt, mỗi loại chẵn con, đủ 24 hình; cài đặt lạ không làm hỏng ván', () => {
  assert.deepEqual(LEVELS.map(({ w, h }) => [w, h]), [[6, 8], [8, 10], [9, 16], [9, 16], [9, 16]]);
  assert.deepEqual(LEVELS.map((l) => l.falls), [[''], [''], [''], ['', 'xuống', 'lên', 'trái', 'phải', 'giữa-ngang', 'tách-ngang', 'giữa', 'tách', 'đổi'], ['đổi', 'đổi góc', 'giữa', 'xuống phải']]);
  for (const l of LEVELS) assert.ok(!l.secs || l.secs.length === l.falls.length);
  for (const [i, { w, h, kinds }] of LEVELS.entries()) {
    const n = Object.values(count(deal(i, 1)));
    assert.equal(n.length, kinds);
    assert.ok(n.every((k) => k === (w * h) / kinds && k % 2 === 0));
  }
  assert.equal(new Set(THU.map((t) => t.file)).size, 24);
  assert.equal(new Set(THU.map((t) => t.name)).size, 24);
  for (const { file } of THU) assert.ok(existsSync(new URL(`../noithu/hinh/${file}.webp`, import.meta.url)), `thiếu ${file}, chạy: node typhu/ve/xuat.mjs noithu`);
  for (const config of [null, { level: 99 }, { level: 'x' }]) assert.ok(LEVELS[start(['A'], { config }, NOW).level]);
});

test('cùng hạt giống thì mọi máy nhận cùng bàn; viền luôn trống; bàn nào cũng có nước đi', () => {
  LEVELS.forEach(({ w, h }, level) => {
    assert.deepEqual(deal(level, 42), deal(level, 42));
    assert.notDeepEqual(deal(level, 42), deal(level, 43));
    for (let seed = 0; seed < 50; seed++) {
      const c = deal(level, seed), W = w + 2;
      assert.ok(c.every((k, i) => { const x = i % W, y = Math.floor(i / W); return !!k === (x > 0 && x <= w && y > 0 && y <= h); }));
      assert.ok(hint(c, W));
    }
  });
});

test('nối thẳng, gấp 1 lần, gấp 2 lần, vòng ngoài mép; trả về đúng các điểm gấp', () => {
  let b = parse('.....', '.A.A.', '.....');
  assert.deepEqual(link(b.cells, b.W, at(b, 1, 1), at(b, 3, 1)), [at(b, 1, 1), at(b, 3, 1)]);
  b = parse('....', '.AB.', '..A.', '....');
  assert.deepEqual(link(b.cells, b.W, at(b, 1, 1), at(b, 2, 2)), [at(b, 1, 1), at(b, 1, 2), at(b, 2, 2)]);
  b = parse('.....', '.ABA.', '.CDC.', '.....'); // A bị B chắn: vòng lên trên bàn
  assert.deepEqual(link(b.cells, b.W, at(b, 1, 1), at(b, 3, 1)), [at(b, 1, 1), at(b, 1, 0), at(b, 3, 0), at(b, 3, 1)]);
});

test('không nối: khác loại, chính nó, ô trống, đường cần 4 đoạn', () => {
  const b = parse('.....', '.BCD.', '.EAF.', '.GAH.', '.....');
  assert.ok(link(b.cells, b.W, at(b, 2, 2), at(b, 2, 3)));
  assert.equal(link(b.cells, b.W, at(b, 1, 1), at(b, 2, 1)), null);
  assert.equal(link(b.cells, b.W, at(b, 2, 2), at(b, 2, 2)), null);
  assert.equal(link(b.cells, b.W, 0, 1), null);
  const far = parse('.....', '.BAC.', '.DEF.', '.GAH.', '.....'); // từ A trên vòng ra ngoài tới A dưới phải gấp 4 lần
  assert.equal(link(far.cells, far.W, at(far, 2, 1), at(far, 2, 3)), null);
});

test('không nối xuyên từ cuối hàng này sang đầu hàng kế', () => {
  const b = parse('A.B', '.BA', '...'); // không có viền, để thử mép mảng
  const p = link(b.cells, b.W, 0, 5);
  for (const [i, q] of (p || []).slice(1).entries()) assert.ok(q % 3 === p[i] % 3 || Math.floor(q / 3) === Math.floor(p[i] / 3));
});

test('xáo lại: giữ nguyên chỗ trống và số con, cùng hạt giống ra cùng kết quả, xáo xong có nước đi', () => {
  const stuck = parse('.....', '.ABC.', '.D.D.', '.CEA.', '.B.E.', '.....').cells;
  for (let seed = 0; seed < 30; seed++) {
    const m = mix(stuck, 5, seed);
    assert.deepEqual(m, mix(stuck, 5, seed));
    assert.deepEqual(count(m), count(stuck));
    assert.ok(m.every((c, i) => !!c === !!stuck[i]) && hint(m, 5));
  }
  const col = parse('...', '.A.', '.B.', '.A.', '.B.', '...'); // còn một cột
  assert.ok(hint(mix(col.cells, col.W, 1), col.W));
  assert.deepEqual(mix([0, 0, 0, 0], 2, 1), [0, 0, 0, 0]);
});

test('dồn đúng 4 hướng, giữ thứ tự, không lấn ra viền; đứng yên thì không đổi', () => {
  const b = parse('.....', '.A.B.', '...C.', '.D...', '.....');
  const to = (...rows) => parse(...rows).cells;
  assert.deepEqual(fall(b.cells, b.W, ''), b.cells);
  assert.deepEqual(fall(b.cells, b.W, 'xuống'), to('.....', '.....', '.A.B.', '.D.C.', '.....'));
  assert.deepEqual(fall(b.cells, b.W, 'lên'), to('.....', '.A.B.', '.D.C.', '.....', '.....'));
  assert.deepEqual(fall(b.cells, b.W, 'trái'), to('.....', '.AB..', '.C...', '.D...', '.....'));
  assert.deepEqual(fall(b.cells, b.W, 'phải'), to('.....', '..AB.', '...C.', '...D.', '.....'));
});

test('Siêu khó: vào giữa, vào góc', () => {
  const b = parse('....', '.A..', '..B.', '.C..', '.DE.', '....');
  const to = (...rows) => parse(...rows).cells;
  assert.deepEqual(fall(b.cells, b.W, 'giữa'), to('....', '....', '.AB.', '.CE.', '.D..', '....'));
  assert.deepEqual(fall(b.cells, b.W, 'xuống phải'), to('....', '....', '..A.', '.CB.', '.DE.', '....'));
  assert.deepEqual(fall(b.cells, b.W, 'lên trái'), to('....', '.AB.', '.CE.', '.D..', '....', '....'));
});

test('Cổ điển: ép vào giữa, tách ra hai đầu theo hàng và theo cột; bề lẻ thì ô giữa thuộc nửa sau', () => {
  const b = parse('.......', '.A.B.C.', '...D...', '.E...F.', '.......', '.G.H...', '.......');
  const to = (...rows) => parse(...rows).cells;
  assert.deepEqual(fall(b.cells, b.W, 'giữa-ngang'), to('.......', '..ABC..', '...D...', '..EF...', '.......', '..GH...', '.......'));
  assert.deepEqual(fall(b.cells, b.W, 'tách-ngang'), to('.......', '.A..BC.', '.....D.', '.E...F.', '.......', '.G...H.', '.......'));
  assert.deepEqual(fall(b.cells, b.W, 'tách'), to('.......', '.A.B.C.', '...D...', '.......', '.E.....', '.G.H.F.', '.......'));
});

test('Siêu khó: màn đổi hướng, đổi góc xoay theo số cặp đã nối; xáo không làm lệch', () => {
  const W = 11, run = (stage, kind) => {
    const seen = [];
    for (let c = deal(4, 5, stage), n = 0; n < 5; n++) {
      const dir = turnDir(c, W, kind), p = hint(c, W);
      assert.equal(turnDir(mix(c, W, n), W, kind), dir);
      seen.push(dir);
      c = fall(c.with(p[0], 0).with(p[1], 0), W, dir);
      if (!hint(c, W)) c = mix(c, W, n);
    }
    return seen;
  };
  assert.deepEqual(run(0, 'đổi'), ['xuống', 'trái', 'lên', 'phải', 'xuống']);
  assert.deepEqual(run(3, 'đổi góc'), ['xuống phải', 'xuống trái', 'lên trái', 'lên phải', 'xuống phải']);
  assert.equal(turnDir(deal(4, 5), W, 'giữa'), 'giữa');
});

test('Siêu khó chia bàn hiểm hơn: ít cặp nối được hơn cùng cỡ bàn ở Cổ điển', () => {
  const pairs = (c) => c.reduce((n, k, a) => n + (k ? c.filter((q, b) => b > a && q === k && link(c, 11, a, b)).length : 0), 0);
  const sum = (level) => Array.from({ length: 12 }, (_, seed) => pairs(deal(level, seed))).reduce((a, b) => a + b);
  assert.ok(sum(4) < sum(3));
});

test('chơi tới hết mọi màn được ở mọi mức, bí thì xáo; các màn chia bài khác nhau', () => {
  LEVELS.forEach(({ w, falls }, level) => {
    const W = w + 2;
    for (let seed = 0; seed < 10; seed++) {
      let mixes = 0;
      falls.forEach((dir, stage) => {
        let c = deal(level, seed, stage);
        if (stage) assert.notDeepEqual(c, deal(level, seed));
        while (c.some(Boolean)) {
          const p = hint(c, W);
          if (!p) { c = mix(c, W, seed + ++mixes); continue; }
          assert.equal(c[p[0]], c[p[1]]);
          const left = c.filter(Boolean).length;
          c = fall(c.with(p[0], 0).with(p[1], 0), W, turnDir(c, W, dir));
          assert.equal(c.filter(Boolean).length, left - 2);
        }
      });
    }
  });
});

test('ván đua: xong trước thắng, người còn lại vẫn chơi tiếp', () => {
  let s = start(['A', 'B'], { config: { level: 2 } }, NOW);
  assert.deepEqual([s.level, s.startAt], [2, NOW]);
  s = apply(s, 'B', { type: 'done' }, NOW + 9000).state;
  assert.deepEqual([s.winner, viewFor(s, 'A').waitingOn], [null, ['A']]);
  s = apply(s, 'A', { type: 'quit' }, NOW + 9500).state;
  assert.equal(s.winner, 'B');
});

test('hết giờ: giữ điểm; có người qua hết màn thì người đó thắng, không thì ai nhiều điểm nhất thắng', () => {
  const classic = (ids) => start(ids, { config: { level: 3 } }, NOW), out = (score, stage = 1) => ({ type: 'out', score, stage });
  const run = (s, ...steps) => steps.reduce((t, [id, a]) => apply(t, id, a, NOW + 5000).state, s);
  let s = run(classic(['A', 'B', 'C']), ['A', out(300)], ['B', out(520, 2)]);
  assert.deepEqual([s.winner, viewFor(s, 'C').waitingOn, s.out.B], [null, ['C'], { score: 520, stage: 2 }]);
  assert.equal(apply(s, 'A', { type: 'done' }, NOW + 6000).ok, false); // đã hết giờ thì không báo xong được nữa
  const won = run(s, ['C', { type: 'done' }]);
  assert.equal(won.winner, 'C');
  const byScore = run(s, ['C', { type: 'quit' }]);
  assert.deepEqual([byScore.winner, byScore.points], ['B', undefined]);
  assert.equal(forceSkip(s, ['C']).winner, 'B');
  assert.deepEqual(run(s, ['C', out(520)]).winner, ['B', 'C']);
  assert.equal(run(classic(['A']), ['A', out(900)]).winner, NONE);
  assert.equal(run(classic(['A', 'B']), ['A', out(0, 0)], ['B', { type: 'quit' }]).winner, NONE);
});

test('ván lưu từ bản cũ chưa có out vẫn xem và chơi tiếp được', () => {
  const { out, ...old } = start(['A', 'B'], { config: { level: 3 } }, NOW);
  assert.deepEqual(viewFor(old, 'A').out, {});
  const s = apply(old, 'A', { type: 'quit' }, NOW).state;
  assert.equal(apply(s, 'B', { type: 'out', score: 5, stage: 0 }, NOW).state.winner, 'B');
});

test('báo hết giờ lạ bị từ chối; mức không có thanh giờ thì không hết giờ được', () => {
  const s = start(['A', 'B'], { config: { level: 3 } }, NOW);
  for (const a of [{ score: -1, stage: 0 }, { score: 1.5, stage: 0 }, { score: '9', stage: 0 }, { score: 9, stage: LEVELS[3].falls.length }, { score: 9 }]) assert.equal(apply(s, 'A', { type: 'out', ...a }, NOW).ok, false);
  assert.equal(apply(start(['A'], { config: { level: 0 } }, NOW), 'A', { type: 'out', score: 9, stage: 0 }, NOW).ok, false);
});
