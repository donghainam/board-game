import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPES, SIZE, EASY, start, fits, hasRoom, land, put, solvable, deal, restore } from '../xepkhoi/engine.js';
import { rng } from '../shared/util.js';

const board = (...rows) => rows.join('').split('').map((c) => (c === '.' ? 0 : +c));
const EMPTY = Array(SIZE * SIZE).fill(0);
const pic = ({ w, h, cells }) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (cells.some(([i, j]) => i === x && j === y) ? '#' : '.')).join('')).join('/');
const id = (p) => { const i = SHAPES.findIndex((s) => pic(s) === p); assert.ok(i >= 0, `không có khối ${p}`); return i; };
const game = (cells, tray, more) => ({ cells, tray, turn: 1, score: 0, run: 0, over: false, ...more });
const [ONE, BAR2, BAR5, BIG] = ['#', '##', '#####', '###/###/###'].map(id);
// Bàn cờ xen kẽ: chỉ khối 1 ô đặt vừa, không hàng hay cột nào sắp đầy.
const CHECKER = EMPTY.map((_, i) => ((i + (i >> 3)) % 2 ? 1 : 0));

test('37 hình khác nhau, từ 1 tới 9 ô, đủ mọi chiều xoay và lật', () => {
  const pics = SHAPES.map(pic), turn = (p) => { const r = p.split('/'); return [...r[0]].map((_, x) => r.map((l) => l[x]).reverse().join('')).join('/'); };
  assert.equal(SHAPES.length, 37);
  assert.equal(new Set(pics).size, 37);
  for (const s of SHAPES) {
    assert.ok(s.cells.length >= 1 && s.cells.length <= 9);
    assert.ok(s.color >= 1 && s.color <= 6);
    assert.ok(pics.includes(turn(pic(s))), `thiếu chiều xoay của ${pic(s)}`);
    assert.ok(pics.includes(pic(s).split('/').map((r) => [...r].reverse().join('')).join('/')), `thiếu hình lật của ${pic(s)}`);
  }
});

test('ván mới: bàn trống, 3 khối, lượt 1', () => {
  const s = start(rng(1));
  assert.deepEqual(s.cells, EMPTY);
  assert.equal(s.tray.length, 3);
  assert.ok(s.tray.every((i) => SHAPES[i]));
  assert.deepEqual([s.turn, s.score, s.run, s.over], [1, 0, 0, false]);
});

test('đặt khối: tô đúng ô, khối rời khay, mỗi ô 1 điểm, ván cũ không bị sửa', () => {
  const L = id('#./##'), s = game(EMPTY, [BAR2, L, ONE]), t = put(s, 1, 6, 6);
  assert.deepEqual(t.cells.flatMap((c, i) => (c ? [i] : [])), [54, 62, 63]);
  assert.ok([54, 62, 63].every((i) => t.cells[i] === SHAPES[L].color));
  assert.deepEqual(t.tray, [BAR2, null, ONE]);
  assert.equal(t.score, 3);
  assert.deepEqual(s, game(EMPTY, [BAR2, L, ONE]));
});

test('không đặt được thì trả lại đúng ván cũ: đè ô khác, ra ngoài bàn, chỗ khay đã trống, ván đã hết', () => {
  const s = game(EMPTY.with(0, 1), [BAR2, null, ONE]);
  assert.equal(put(s, 0, 0, 0), s);
  for (const [x, y] of [[7, 0], [-1, 3], [3, -1], [3, 8]]) assert.equal(put(s, 0, x, y), s, `${x},${y}`);
  assert.equal(put(s, 1, 3, 3), s);
  const end = { ...s, over: true };
  assert.equal(put(end, 0, 3, 3), end);
});

test('đầy hàng thì xoá hàng đó, các ô khác đứng yên', () => {
  const s = game(board('........', '........', '........', '3.......', '111111..', '.2......', '........', '........'), [BAR2, ONE, ONE]), t = put(s, 0, 6, 4);
  assert.deepEqual(t.cells, board('........', '........', '........', '3.......', '........', '.2......', '........', '........'));
  assert.equal(t.score, 2 + 10);
});

test('đầy cột thì xoá cột đó', () => {
  const s = game(EMPTY.map((_, i) => (i % 8 === 2 && i >= 8 ? 4 : i === 63 ? 5 : 0)), [ONE, ONE, ONE]), t = put(s, 0, 2, 0);
  assert.deepEqual(t.cells, EMPTY.with(63, 5));
  assert.equal(t.score, 1 + 10);
});

test('một khối làm đầy cả hàng lẫn cột thì xoá cùng lúc, 2 đường được 40 điểm', () => {
  const s = game(EMPTY.map((_, i) => ((i >> 3 === 3) !== (i % 8 === 5) ? 1 : 0)), [ONE, ONE, ONE]), t = put(s, 0, 5, 3);
  assert.deepEqual(t.cells, EMPTY);
  assert.equal(t.score, 1 + 40);
  assert.equal(land(s.cells, ONE, 5, 3).gone.size, 15);
});

test('3 hàng cùng lúc được 90 điểm', () => {
  const s = game(EMPTY.map((_, i) => (i < 24 && i % 8 < 5 ? 1 : 0)), [BIG, ONE, ONE]);
  assert.equal(put(s, 0, 5, 0).score, 9 + 90);
});

test('chuỗi: khối thứ k liên tiếp có xoá thì điểm xoá nhân k, khối không xoá gì đưa chuỗi về 0', () => {
  const row = (y) => (i) => i >> 3 === y && i % 8 < 7;
  let s = game(EMPTY.map((_, i) => (row(0)(i) || row(1)(i) || row(2)(i) ? 1 : 0)), [ONE, ONE, ONE]);
  s = put(s, 0, 7, 0); assert.deepEqual([s.score, s.run], [11, 1]);
  s = put(s, 1, 7, 1); assert.deepEqual([s.score, s.run], [11 + 1 + 20, 2]);
  const kept = put(s, 2, 7, 2, () => 0); assert.deepEqual([kept.score, kept.run, kept.turn], [32 + 1 + 30, 3, 2]); // chuỗi kéo sang lượt sau
  assert.deepEqual([put(s, 2, 0, 5).score, put(s, 2, 0, 5).run], [33, 0]);
});

test('khay chỉ phát lại khi đã đặt hết cả 3 khối', () => {
  let s = game(EMPTY, [ONE, ONE, ONE]);
  s = put(s, 0, 0, 0); s = put(s, 1, 2, 0);
  assert.deepEqual([s.tray, s.turn], [[null, null, ONE], 1]);
  s = put(s, 2, 4, 0, rng(3));
  assert.equal(s.turn, 2);
  assert.ok(s.tray.every((i) => SHAPES[i]));
});

test('thua khi không khối nào còn trong khay đặt vừa; còn một khối đặt được thì chưa thua', () => {
  const s = (tray) => put(game(CHECKER, tray), 0, 0, 0);
  assert.equal(s([ONE, BAR2, BIG]).over, true);
  assert.equal(s([ONE, BIG, ONE]).over, false);
});

test('xét thua sau khi đã xoá hàng', () => {
  const s = game(CHECKER.map((c, i) => (i < 8 ? +(i > 0) : c)), [ONE, BAR5, null]);
  assert.ok(!hasRoom(s.cells, BAR5));
  assert.equal(put(s, 0, 0, 0).over, false); // hàng đầu vừa xoá nên thanh 5 ô có chỗ
});

test('solvable: tính cả thứ tự đặt và chỗ trống có thêm sau khi xoá', () => {
  assert.ok(solvable(EMPTY, [BIG, BIG, BIG]));
  assert.ok(!solvable(CHECKER, [ONE, BIG]));
  const s = CHECKER.map((c, i) => (i < 8 ? +(i > 0) : c));
  assert.ok(solvable(s, [BAR5, ONE])); // phải đặt khối 1 ô trước
  assert.ok(!solvable(s, [BAR5]));
});

test('50 lượt đầu khối phát ra luôn có cách đặt hết, dù bàn chật', () => {
  assert.equal(EASY, 50);
  const rand = rng(7);
  for (let k = 0; k < 30; k++) assert.ok(solvable(CHECKER, deal(CHECKER, 50, rand)));
  for (let g = 0; g < 40; g++) { // đặt bừa cho bàn lộn xộn
    let s = start(rand);
    while (!s.over && s.turn <= EASY) {
      const turn = s.turn, all = s.tray.flatMap((i, slot) => (i === null ? [] : EMPTY.flatMap((_, c) => (fits(s.cells, i, c % 8, c >> 3) ? [[slot, c % 8, c >> 3]] : []))));
      s = put(s, ...all[Math.floor(rand() * all.length)], rand);
      if (s.turn !== turn && s.turn <= EASY) assert.ok(solvable(s.cells, s.tray));
    }
  }
});

test('bốc mãi không ra bộ đặt được thì phát ba khối 1 ô', () => {
  const always = () => (BIG + 0.5) / SHAPES.length; // lúc nào cũng ra khối 3×3
  assert.deepEqual(deal(EMPTY, 1, always), [BIG, BIG, BIG]);
  assert.deepEqual(deal(CHECKER, 50, always), [ONE, ONE, ONE]);
});

test('từ lượt 51 phát ngẫu nhiên, không kiểm tra có đặt được không', () => {
  const always = () => (BIG + 0.5) / SHAPES.length;
  assert.deepEqual(deal(CHECKER, 51, always), [BIG, BIG, BIG]);
});

test('hình nào cũng có cơ hội ra như nhau', () => {
  const rand = rng(11), n = Array(SHAPES.length).fill(0);
  for (let k = 0; k < 12000; k++) for (const i of deal(EMPTY, 99, rand)) n[i]++;
  const avg = 36000 / SHAPES.length;
  assert.ok(n.every((c) => c > avg * 0.85 && c < avg * 1.15), n.join());
});

test('ván lưu: đọc lại đúng ván, kể cả khay; ván hỏng hoặc đã hết thì bỏ', () => {
  const s = put(start(rng(5)), 0, 0, 0), back = (o) => restore(JSON.parse(JSON.stringify(o)));
  assert.deepEqual(back(s), s);
  const bad = [null, 'x', {}, { ...s, over: true }, { ...s, cells: s.cells.slice(1) }, { ...s, cells: s.cells.with(3, 9) }, { ...s, cells: s.cells.with(3, 0.5) }, { ...s, tray: [null, null, null] },
    { ...s, tray: s.tray.slice(1) }, { ...s, tray: s.tray.with(1, 37) }, { ...s, tray: s.tray.with(1, 'toString') }, { ...s, turn: 0 }, { ...s, score: -1 }, { ...s, score: '9' }, { ...s, run: null },
    game(CHECKER, [BIG, null, BAR2])]; // không còn nước nào mà chưa ghi là hết ván
  for (const o of bad) assert.equal(back(o), null, JSON.stringify(o)?.slice(0, 200));
});
