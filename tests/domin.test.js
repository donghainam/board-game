import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, apply, viewFor, layMines, neighbors, LEVELS, LOST } from '../domin/engine.js';

// Bàn cố định để test: đặt mìn bằng tay, bỏ qua bước rải mìn ngẫu nhiên.
const board = (w, h, mineList) => {
  const s = start(['A']);
  const mines = Array(w * h).fill(0);
  mineList.forEach((i) => { mines[i] = 1; });
  return { ...s, w, h, n: mineList.length, mines, open: Array(w * h).fill(0), flag: Array(w * h).fill(0), left: w * h - mineList.length, startAt: 0 };
};

test('10 màn, mật độ mìn tăng dần; rải đúng số mìn và chừa ô đầu + 8 ô quanh', () => {
  assert.equal(LEVELS.length, 10);
  LEVELS.forEach(([w, h, n], k) => k && assert.ok(n / (w * h) >= LEVELS[k - 1][2] / (LEVELS[k - 1][0] * LEVELS[k - 1][1]) - 0.01));
  for (const [w, h, n] of LEVELS) for (const safe of [0, w * h - 1, Math.floor(w * h / 2)]) {
    const m = layMines(w, h, n, safe);
    assert.equal(m.reduce((a, b) => a + b, 0), n);
    assert.ok([safe, ...neighbors(w, h, safe)].every((i) => !m[i]));
  }
});

test('lần mở đầu tiên luôn an toàn và loang ra vùng trống; người xem không mở được', () => {
  const s = start(['A'], { level: 0 });
  assert.equal(apply(s, 'B', { type: 'open', i: 0 }).ok, false);
  const r = apply(s, 'A', { type: 'open', i: 27 }, 1000);
  assert.ok(r.ok);
  assert.equal(r.state.startAt, 1000);
  assert.notEqual(r.state.winner, LOST);
  assert.equal(viewFor(r.state, 'A').cells[27], 0); // ô 0 → đã loang
  assert.equal(viewFor(r.state, 'A').mines, null); // chưa hết ván: không lộ mìn
});

test('trúng mìn thì thua (không ai được điểm), mở hết ô an toàn thì thắng', () => {
  // 3×1: [mìn][1][0]
  let s = board(3, 1, [0]);
  const lost = apply(s, 'A', { type: 'open', i: 0 }, 5).state;
  assert.equal(lost.winner, LOST);
  assert.deepEqual(lost.points, {});
  assert.deepEqual(viewFor(lost, 'A').mines, [0]);
  s = apply(s, 'A', { type: 'open', i: 2 }).state; // 0 → loang sang ô 1
  assert.equal(s.winner, 'A');
  assert.deepEqual(viewFor(s, 'A').cells, [-1, 1, 0]);
  assert.equal(apply(s, 'A', { type: 'open', i: 0 }).ok, false);
});

test('cắm cờ: không mở được ô có cờ; mở nhanh ô số khi đủ cờ', () => {
  // 3×3, mìn ở góc 0; ô giữa (4) là số 1.
  let s = board(3, 3, [0]);
  s = apply(s, 'A', { type: 'open', i: 4 }).state;
  assert.equal(viewFor(s, 'A').cells[4], 1);
  assert.equal(apply(s, 'A', { type: 'open', i: 4 }).ok, false); // chưa cắm cờ
  s = apply(s, 'A', { type: 'flag', i: 0 }).state;
  assert.equal(viewFor(s, 'A').cells[0], -2);
  assert.equal(apply(s, 'A', { type: 'open', i: 0 }).ok, false);
  s = apply(s, 'A', { type: 'open', i: 4 }).state; // mở nhanh → mở hết 7 ô còn lại → thắng
  assert.equal(s.winner, 'A');
  // Cờ sai chỗ thì mở nhanh trúng mìn
  let t = board(3, 3, [0]);
  t = apply(t, 'A', { type: 'open', i: 4 }).state;
  t = apply(t, 'A', { type: 'flag', i: 8 }).state;
  assert.equal(apply(t, 'A', { type: 'open', i: 4 }).state.winner, LOST);
});

test('dữ liệu lạ từ mạng bị từ chối', () => {
  const s = start(['A']);
  for (const i of [-1, 64, 1.5, '3', undefined]) assert.equal(apply(s, 'A', { type: 'open', i }).ok, false);
  assert.equal(apply(s, 'A', { type: 'boom', i: 0 }).ok, false);
  assert.equal(start(['A'], { level: 99 }).level, 9);
});

test('đồng hồ dừng khi người chơi rời trang, quay lại thì chạy tiếp', () => {
  const t0 = 1000, dem = 8 * 3600e3; // rời trang cả đêm
  let s = apply(start(['A']), 'A', { type: 'open', i: 27 }, t0).state;
  s = apply(s, 'A', { type: 'pause' }, t0 + 5000).state;
  assert.equal(viewFor(s, 'A').pausedAt - viewFor(s, 'A').startAt, 5000);
  assert.equal(apply(s, 'A', { type: 'pause' }, t0 + 9000).state.pausedAt, t0 + 5000, 'báo dừng lần nữa không đổi mốc');
  s = apply(s, 'A', { type: 'resume' }, t0 + 5000 + dem).state;
  assert.equal(s.pausedAt, null);
  assert.equal(t0 + 7000 + dem - s.startAt, 7000, 'chỉ tính lúc ở trong trang');
  assert.equal(apply(s, 'A', { type: 'resume' }, t0 + 9000 + dem).state.startAt, s.startAt, 'đang chạy thì thôi');
});

test('đồng hồ: đi nước đầu lúc đang dừng thì tự chạy tiếp; kỷ lục không cộng lúc vắng mặt', () => {
  let s = { ...board(3, 1, [0]), startAt: 1000 };
  s = apply(s, 'A', { type: 'pause' }, 4000).state;
  s = apply(s, 'A', { type: 'open', i: 2 }, 904000).state; // vắng 15 phút, quay lại mở ô cuối
  assert.equal(s.winner, 'A');
  assert.equal(s.endAt - s.startAt, 3000);
});

test('đồng hồ: chưa mở ô nào thì không có gì để dừng; chủ bàn dừng hộ người chơi rớt mạng, nhưng chỉ người chơi mới chạy tiếp được', () => {
  assert.equal(apply(start(['A']), 'A', { type: 'pause' }, 5).state.pausedAt, null);
  let s = apply(start(['A']), 'A', { type: 'open', i: 27 }, 1000).state;
  s = apply(s, 'HOST', { type: 'pause' }, 2000).state;
  assert.equal(s.pausedAt, 2000);
  assert.equal(apply(s, 'HOST', { type: 'resume' }, 3000).ok, false);
});
