import { test } from 'node:test';
import assert from 'node:assert/strict';
import { W, H, PIECES, POINTS, TARGET, NONE, start, apply, viewFor, forceSkip, pieceAt, open, save, restore, step, move, turn, drop } from '../xepgach/engine.js';
import { rng } from '../shared/util.js';

const NOW = 1_000_000;
// Bàn vẽ bằng chữ, chỉ cần ghi các hàng dưới cùng: '#' là ô có gạch
const wall = (...rows) => [...Array((H - rows.length) * W).fill(0), ...rows.join('').split('').map((c) => (c === '#' ? 1 : 0))];
const spots = (g) => PIECES[g.id][g.r].map(([a, b]) => [g.x + a, g.y + b]);
const bottom = (g) => Math.max(...spots(g).map(([, y]) => y));
const count = (cells) => cells.filter(Boolean).length;
const I = 0, O = 1, T = 2;
// Ván có khối id vừa rơi tới (x, y) lúc ms
const put = (id, r, x, y, cells = wall(), ms = 0) => step({ ...open(1), cells, id, r, x, y: y - 1, fall: ms, rest: null }, ms);

test('chuỗi khối: cùng hạt giống thì giống nhau, cứ 7 khối đủ cả 7 kiểu', () => {
  const run = (seed) => Array.from({ length: 70 }, (_, n) => pieceAt(seed, n));
  assert.deepEqual(run(42), run(42));
  assert.notDeepEqual(run(42), run(43));
  for (let i = 0; i < 70; i += 7) assert.deepEqual(run(42).slice(i, i + 7).sort(), [0, 1, 2, 3, 4, 5, 6]);
  assert.ok(new Set(Array.from({ length: 200 }, (_, s) => pieceAt(s, 0))).size === 7);
});

test('7 kiểu khối, kiểu nào cũng 4 ô ở cả 4 chiều, không kiểu nào trùng nhau', () => {
  const key = (cells) => { const x0 = Math.min(...cells.map((c) => c[0])), y0 = Math.min(...cells.map((c) => c[1])); return cells.map(([x, y]) => `${x - x0},${y - y0}`).sort().join(' '); };
  assert.equal(PIECES.length, 7);
  for (const turns of PIECES) { assert.equal(turns.length, 4); for (const c of turns) assert.equal(new Set(c.map(String)).size, 4); }
  const all = PIECES.map((turns) => new Set(turns.map(key)));
  assert.deepEqual(all.map((s) => s.size), [2, 1, 4, 2, 2, 4, 4]);
  assert.equal(new Set(all.flatMap((s) => [...s])).size, 19);
});

test('khối mới hiện ở hàng trên cùng, giữa bàn, không thò lên nóc', () => {
  for (let seed = 0; seed < 40; seed++) {
    const g = open(seed), xs = spots(g).map(([x]) => x);
    assert.deepEqual([g.id, g.n, g.score, g.over], [pieceAt(seed, 0), 0, 0, false]);
    assert.equal(Math.min(...spots(g).map(([, y]) => y)), 0);
    assert.ok(Math.abs(Math.min(...xs) - (W - 1 - Math.max(...xs))) <= 1);
  }
});

test('bàn 11 cột, 20 hàng', () => assert.deepEqual([W, H, open(1).cells.length], [11, 20, 220]));

test('khối rơi đều 1 giây một hàng, đầu ván hay cuối ván như nhau; chưa tới giờ thì trả lại đúng ván cũ', () => {
  const g = open(1);
  assert.equal(step(g, 999), g);
  assert.equal(step(g, 1000).y, g.y + 1);
  assert.equal(step(g, 3000).y, g.y + 3);
  const late = put(O, 0, 3, 0, wall(), 1_800_000);
  assert.deepEqual([step(late, 1_800_999).y, step(late, 1_801_000).y], [0, 1]);
});

test('dịch: đi một ô, sát tường hay sát gạch thì đứng yên', () => {
  const g = put(O, 0, 3, 5);
  assert.deepEqual([move(g, 10, 1).x, move(g, 10, -1).x], [4, 2]);
  assert.equal(move(put(O, 0, 0, 5), 10, -1).x, 0);
  assert.equal(move(put(O, 0, W - 2, 5), 10, 1).x, W - 2);
  assert.equal(move(put(O, 0, 0, H - 3, wall('..#........', '..#........')), 10, 1).x, 0);
  const top = wall('.....#.....', ...Array(H - 1).fill('...........')); // gạch ở ngay hàng trên cùng cũng chắn
  assert.equal(move(put(O, 0, 3, 0, top), 10, 1).x, 3);
});

test('xoay: theo kim đồng hồ, vướng thì nhích ngang tối đa 2 ô, vẫn vướng thì không xoay', () => {
  const t = turn(put(T, 0, 3, 5), 10); // chữ T chĩa lên, xoay thì chĩa sang phải
  assert.deepEqual([t.r, t.x], [1, 3]);
  assert.deepEqual(spots(t).map(String).sort(), ['4,5', '4,6', '4,7', '5,6']);
  let g = put(T, 0, 3, 5);
  for (let i = 0; i < 4; i++) g = turn(g, 10);
  assert.deepEqual([g.r, g.x, g.y], [0, 3, 5]);
  // Thanh dài đứng sát tường trái và tường phải: nằm ngang ra thì phải nhích vào trong
  const left = put(I, 1, -2, 5), right = put(I, 1, W - 3, 5);
  assert.deepEqual([spots(left)[0][0], spots(right)[0][0]], [0, W - 1]);
  for (const s of [left, right]) { const q = turn(s, 10); assert.equal(q.r, 2); assert.ok(spots(q).every(([x]) => x >= 0 && x < W)); }
  // Kẹt giữa hai bức tường gạch thì không xoay được
  const shaft = put(I, 1, 2, H - 4, wall(...Array(5).fill('####.######')));
  assert.equal(turn(shaft, 10).r, 1);
});

test('chạm đáy còn 0,5 giây; dịch hay xoay không làm giờ chờ tính lại', () => {
  const g = put(O, 0, 3, H - 2);
  assert.equal(step(g, 499).n, 0);
  assert.equal(step(g, 500).n, 1);
  let m = g;
  for (let ms = 100; ms < 500; ms += 100) m = move(m, ms, ms % 200 ? 1 : -1);
  assert.equal(step(m, 499).n, 0);
  assert.equal(step(m, 500).n, 1);
});

test('trượt khỏi mép gạch thì rơi tiếp, chạm đáy mới thì có giờ chờ mới', () => {
  const g = put(O, 0, 3, H - 5, wall('...##......', '...##......', '...##......'));
  let m = move(move(g, 400, 1), 410, 1); // hết đất đỡ
  assert.equal(m.x, 5);
  m = step(m, 1000);
  assert.deepEqual([m.n, m.y], [0, H - 4]);
  assert.equal(bottom(step(m, 3000)), H - 1);
  assert.equal(step(m, 3000 + 499).n, 0);
  assert.equal(step(m, 3000 + 500).n, 1);
});

test('trượt ra ngoài rồi trượt lại sau khi hết giờ chờ thì nằm xuống ngay lúc đó', () => {
  const g = put(O, 0, 4, H - 5, wall('...##......', '...##......', '...##......')), back = step(move(move(g, 400, 1), 600, -1), 600);
  assert.deepEqual([back.n, back.born], [1, 600]);
});

test('rơi thẳng: một phát xuống tới chỗ có gạch đỡ rồi nằm luôn, khối sau hiện ra ngay', () => {
  const g = drop(put(O, 0, 3, 0, wall('...#.......')), 200);
  assert.deepEqual([g.n, g.born, g.score, g.r], [1, 200, 0, 0]);
  assert.deepEqual(g.cells, wall('...##......', '...##......', '...#.......'));
  const under = drop(put(O, 0, 3, 0, wall('####.......', '...........', '...........')), 200); // không chui xuống dưới mái
  assert.equal(count(under.cells.slice(0, (H - 3) * W)), 4);
  assert.equal(drop(put(I, 1, W - 3, 0, wall('##########.', '##########.')), 200).score, 300);
  assert.equal(drop(put(O, 0, 3, H - 2), 200).n, 1); // đang chạm đáy thì nằm luôn
});

test('rơi thẳng: khối vừa hiện ra chưa tới 0,15 giây thì bỏ qua, khỏi mất oan khối sau vì bấm trễ hay bấm đúp', () => {
  const g = drop(put(O, 0, 3, 0), 200);
  assert.equal(drop(g, 349), g);
  assert.equal(drop(g, 350).n, 2);
});

test('xoá 1 tới 4 hàng được 100, 300, 500, 800; gạch phía trên rơi xuống đúng số hàng', () => {
  assert.deepEqual(POINTS, [0, 100, 300, 500, 800]);
  for (let k = 1; k <= 4; k++) {
    const rows = Array.from({ length: 4 }, (_, i) => (i >= 4 - k ? '##########.' : '.#########.'));
    const g = step(put(I, 1, W - 3, H - 4, wall('#..........', ...rows)), 500);
    assert.deepEqual([g.n, g.score, g.gone], [1, POINTS[k], Array.from({ length: k }, (_, i) => H - k + i)]);
    assert.equal(g.cells[(H - 5 + k) * W], 1); // viên lẻ ở trên cùng tụt k hàng
    assert.equal(count(g.cells), 1 + (4 - k) * (W - 1));
  }
});

test('xoá các hàng cách quãng vẫn đúng', () => {
  const g = step(put(I, 1, W - 3, H - 4, wall('##########.', '#.########.', '##########.', '.#########.')), 500);
  assert.deepEqual([g.score, g.gone], [300, [H - 4, H - 2]]);
  assert.deepEqual(g.cells, wall('#.#########', '.##########'));
});

test('thua khi khối mới không còn chỗ, hoặc nằm xuống mà còn thò lên trên nóc; thua rồi thì đứng yên', () => {
  const tower = Array.from({ length: H }, (_, y) => (y < 2 ? '...........' : '###.#######'));
  const g = step(put(O, 0, 3, 0, wall(...tower)), 500);
  assert.deepEqual([g.over, g.n], [true, 1]);
  const high = step(put(I, 1, -2, -1, wall(...Array(H - 3).fill('#..........'))), 500);
  assert.equal(high.over, true);
  assert.equal(restore(1, save(high)).over, true); // mở lại vẫn là đã thua
  for (const f of [(s) => step(s, 1e6), (s) => move(s, 1e6, 1), (s) => turn(s, 1e6), (s) => drop(s, 1e6)]) assert.equal(f(g), g);
  const side = step(put(O, 0, 0, 0, wall(...tower)), 500); // nằm sát nóc nhưng không chắn chỗ khối mới
  assert.deepEqual([side.over, side.n, side.cells.slice(0, W)], [false, 1, [1, 1, ...Array(W - 2).fill(0)]]);
});

test('đủ 10.000 điểm là tới đích: dừng ngay; thiếu 100 điểm thì chơi tiếp', () => {
  assert.equal(TARGET, 10_000);
  const from = (score) => ({ ...put(I, 1, W - 3, 0, wall('##########.')), score }); // thả xuống là xoá 1 hàng
  const near = drop(from(TARGET - 200), 200), done = drop(from(TARGET - 100), 200);
  assert.deepEqual([near.score, near.over], [TARGET - 100, false]);
  assert.deepEqual([done.score, done.over, done.born], [TARGET, true, 200]);
  assert.equal(step(done, 1e6), done);
  assert.equal(restore(1, save(done)).over, true); // mở lại vẫn là đã tới đích
});

// Bấm ngẫu nhiên theo hạt giống, mỗi lần bấm cách nhau vài chục ms
function mash(seed, every, drops, look = () => []) {
  const rand = rng(seed);
  let g = open(seed), ms = 0;
  while (!g.over && ms < 900_000) {
    ms += 1 + Math.floor(rand() * every);
    for (const t of look(ms)) g = step(g, t);
    const k = rand();
    g = k < 0.35 ? move(g, ms, 1) : k < 0.7 ? move(g, ms, -1) : k < 0.95 || !drops ? turn(g, ms) : drop(g, ms);
  }
  return { g, ms };
}

test('xem giờ một lần hay nhiều lần giữa các lần bấm đều ra cùng một ván', () => {
  for (let seed = 1; seed <= 15; seed++) {
    let last = 0;
    const often = mash(seed, 400, true, (ms) => { const out = []; for (let t = last; t < ms; t += 7) out.push(t); last = ms; return out; });
    assert.deepEqual(often.g, mash(seed, 400, true).g);
  }
});

test('ván nào cũng tự hết: không ai bấm gì, hoặc bấm liên tục để câu giờ', () => {
  for (let seed = 0; seed < 20; seed++) assert.equal(step(open(seed), 300_000).over, true);
  for (let seed = 0; seed < 10; seed++) { const { g, ms } = mash(seed, 20, false); assert.ok(g.over && ms < 900_000, `hạt giống ${seed}: ${ms}ms`); }
  assert.equal(step(open(1), 1e9).over, true); // bỏ máy cả ngày rồi quay lại
});

test('lưu rồi mở lại: bàn, điểm, khối đang rơi như cũ; dữ liệu hỏng hoặc của ván khác thì chơi từ đầu', () => {
  let g = open(7), ms = 0;
  while (g.n < 6) g = step(g, ms += 100);
  const data = JSON.parse(JSON.stringify(save(g))), back = restore(7, data);
  assert.deepEqual([back.n, back.cells, back.score, back.id], [g.n, g.cells, g.score, g.id]);
  assert.deepEqual(step(back, 1e6), step(g, 1e6)); // không bấm gì thì chạy tới cuối giống hệt nhau
  const over = step(g, 1e6);
  assert.equal(restore(7, save(over)).over, true);
  for (const bad of [null, 5, {}, { ...data, cells: [1] }, { ...data, cells: data.cells.map(() => 2) }, { ...data, n: -1 }, { ...data, score: 'x' }, { ...data, born: null }]) assert.deepEqual(restore(7, bad), open(7));
  assert.deepEqual(restore(8, data), open(8));
});

const out = (score) => ({ type: 'out', score });
const run = (s, ...steps) => steps.reduce((t, [id, a, ms = 5000]) => apply(t, id, a, NOW + ms).state, s);

test('cả phòng: ai tới đích trước thì thắng, người còn lại chơi tiếp để xếp hạng', () => {
  let s = run(start(['A', 'B', 'C'], {}, NOW), ['A', out(TARGET - 100)], ['B', { type: 'done' }, 90_000]);
  assert.deepEqual([s.startAt, s.winner, viewFor(s, 'C').waitingOn, s.done], [NOW, null, ['C'], [{ id: 'B', ms: 90_000 }]]);
  assert.equal(apply(s, 'B', { type: 'done' }, NOW + 95_000).state, s); // gửi lại vì chưa thấy trả lời thì không đổi gì
  assert.equal(apply(s, 'B', out(100), NOW + 95_000).state, s); // đã về đích thì không thành hết chỗ được nữa
  s = run(s, ['C', { type: 'done' }, 120_000]);
  assert.deepEqual([s.winner, s.done.map((d) => d.id)], ['B', ['B', 'C']]);
  assert.equal(run(start(['A'], {}, NOW), ['A', { type: 'done' }]).winner, 'A');
});

test('cả phòng: không ai tới đích thì ai nhiều điểm nhất thắng', () => {
  const s = run(start(['A', 'B', 'C'], {}, NOW), ['A', out(300)], ['B', out(500)]);
  assert.deepEqual([s.winner, viewFor(s, 'C').waitingOn, s.out.B], [null, ['C'], { score: 500 }]);
  assert.equal(apply(s, 'A', out(900), NOW + 6000).ok, false); // đã dừng thì không sửa điểm được
  assert.equal(apply(s, 'A', { type: 'done' }, NOW + 6000).ok, false);
  assert.equal(run(s, ['C', out(800)]).winner, 'C');
  assert.deepEqual(run(s, ['C', out(500)]).winner, ['B', 'C']);
  assert.equal(run(s, ['C', { type: 'quit' }]).winner, 'B');
  assert.equal(forceSkip(s, ['C']).winner, 'B');
  assert.equal(run(start(['A'], {}, NOW), ['A', out(900)]).winner, NONE);
  assert.equal(run(start(['A', 'B'], {}, NOW), ['A', out(0)], ['B', { type: 'quit' }]).winner, NONE);
});

test('báo dừng sai dữ liệu hoặc thao tác lạ bị từ chối', () => {
  const s = start(['A', 'B'], {}, NOW);
  for (const a of [null, { type: 'x' }, { type: 'out' }, out(-1), out(1.5), out('9'), out(TARGET)]) assert.equal(apply(s, 'A', a, NOW).ok, false);
  assert.equal(apply(s, 'Z', { type: 'quit' }, NOW).ok, false);
});
