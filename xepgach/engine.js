// Luật Xếp gạch — thuần logic. ANam chốt: cả phòng nhận cùng một chuỗi khối rơi, mỗi người xếp trên máy mình, chỉ so điểm;
// không có bóng khối, có khối kế tiếp. Phần ván (dừng, bỏ cuộc, ai thắng) ở shared/race.js.

import { fail, rng, shuffle } from '../shared/util.js';
import { crown, startRace, apply as raceApply, forceSkip as raceSkip, viewFor } from '../shared/race.js';
export { NONE, viewFor } from '../shared/race.js';

export const W = 11, H = 20; // ANam muốn bàn nhiều hàng, nhiều cột hơn 9×18; cỡ này thì ô trên điện thoại gần như không nhỏ đi
export const POINTS = [0, 100, 300, 500, 800]; // điểm khi xoá 0, 1, 2, 3, 4 hàng cùng lúc
// Tốc độ: lúc đầu 1 giây một hàng, cứ 30 giây lên một nấc. 8 nấc đầu (4 phút) tăng nhẹ cho dễ chơi, sau đó tăng mạnh để ván kết thúc.
// Không có mức cao nhất: có thì người giỏi chơi mãi không thua.
const FALL = 1000, EVERY = 30_000, EASY = 8, GENTLE = 0.9, HARD = 0.75;
const LOCK = 500, GUARD = 150; // ms: giờ chờ khi chạm đáy; khối vừa hiện ra chưa tới chừng này thì chưa cho rơi thẳng

// ---------------- Ván của cả phòng (chạy ở máy chủ bàn) ----------------
// out: người hết chỗ → { score, lines }. Họ cũng nằm trong quit nên phần ván đua coi như đã dừng chơi.
export const start = (ids, _opts, now = Date.now()) => startRace(ids, now, { out: {} });

const whole = (n, max) => Number.isInteger(n) && n >= 0 && n < max;
export function apply(s, id, action, now = Date.now()) {
  const { type, score, lines } = action || {}, out = type === 'out';
  if (out ? !(whole(score, 1e7) && whole(lines, 1e5)) : type !== 'quit') return fail('Thao tác không hợp lệ.');
  const r = raceApply(s, id, { type: 'quit' }, now);
  if (!r.ok) return r;
  return { ok: true, state: crown(out ? { ...r.state, out: { ...s.out, [id]: { score, lines } } } : r.state) };
}
export const forceSkip = (s, ids) => crown(raceSkip(s, ids));

// ---------------- Khối ----------------
// PIECES[kiểu][chiều]: 4 ô [x, y] trong khung vuông của khối, chiều sau là chiều trước xoay theo kim đồng hồ.
const turned = (cells, size) => cells.map(([x, y]) => [size - 1 - y, x]);
export const PIECES = [
  ['....', '####', '....', '....'], ['##', '##'], ['.#.', '###', '...'], ['.##', '##.', '...'], ['##.', '.##', '...'], ['#..', '###', '...'], ['..#', '###', '...'],
].map((rows) => {
  const out = [rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y]] : [])))];
  while (out.length < 4) out.push(turned(out.at(-1), rows.length));
  return out;
});
const SIZES = [4, 2, 3, 3, 3, 3, 3]; // cạnh khung vuông của từng kiểu

// Kiểu của khối thứ n: cứ 7 khối liền nhau là một túi đủ cả 7 kiểu, xáo theo hạt giống.
export const pieceAt = (seed, n) => shuffle([...PIECES.keys()], rng(seed + Math.floor(n / 7)))[n % 7];

// ---------------- Bàn (chạy ở máy từng người) ----------------
// Giờ nào cũng là ms từ lúc ván bắt đầu, theo đồng hồ chung của phòng.
export const level = (ms) => 1 + Math.floor(ms / EVERY);
export const pace = (ms) => { const n = level(ms) - 1; return FALL * GENTLE ** Math.min(n, EASY) * HARD ** Math.max(0, n - EASY); }; // ms rơi một hàng

const fits = (g, r, x, y) => PIECES[g.id][r].every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && X < W && Y < H && !(Y >= 0 && g.cells[Y * W + X]); });

// Ván: { seed, n: thứ tự khối đang rơi, cells: W × H ô 0 / 1, score, lines, gone: các hàng vừa xoá (số hàng trước khi xoá), over,
//   born: giờ khối này hiện ra, id, r, x, y: kiểu, chiều, chỗ của khung khối, fall: giờ rơi hàng kế tiếp, rest: giờ nằm xuống, đặt từ lần đầu chạm đáy ở hàng này; null là chưa chạm }
function spawn(g, born) {
  const id = pieceAt(g.seed, g.n), y = -Math.min(...PIECES[id][0].map((c) => c[1]));
  const next = { ...g, born, id, r: 0, x: Math.floor((W - SIZES[id]) / 2), y, fall: born + pace(born), rest: null };
  return fits(next, 0, next.x, y) ? touch(next, born) : { ...next, over: true };
}
export const open = (seed) => spawn({ seed, n: 0, cells: Array(W * H).fill(0), score: 0, lines: 0, gone: [], over: false }, 0);

// Khối vừa đổi chỗ lúc ms: có gì đỡ thì tính giờ nằm xuống, không thì rơi tiếp. rest đã đặt thì giữ, nên dịch qua dịch lại không câu giờ được.
const touch = (g, ms) => (fits(g, g.r, g.x, g.y + 1) ? { ...g, fall: Math.max(g.fall, ms) }
  : { ...g, rest: Math.max(ms, g.rest ?? ms + Math.min(LOCK, 4 * pace(ms))) });

function lock(g, ms) {
  const spots = PIECES[g.id][g.r].map(([a, b]) => [g.x + a, g.y + b]), cells = [...g.cells];
  for (const [x, y] of spots) if (y >= 0) cells[y * W + x] = 1;
  const rows = Array.from({ length: H }, (_, y) => cells.slice(y * W, (y + 1) * W)), gone = [...rows.keys()].filter((y) => rows[y].every(Boolean));
  const kept = rows.filter((_, y) => !gone.includes(y)).flat();
  return spawn({ ...g, n: g.n + 1, cells: [...Array(W * H - kept.length).fill(0), ...kept], score: g.score + POINTS[gone.length], lines: g.lines + gone.length, gone, over: spots.some(([, y]) => y < 0) }, ms);
}

// Cho ván chạy tới giờ ms: tính hết các hàng đã rơi và các khối đã nằm xuống. Xem giờ thưa hay dày đều ra cùng kết quả.
export function step(g, ms) {
  while (!g.over) {
    const down = fits(g, g.r, g.x, g.y + 1), t = down ? g.fall : g.rest;
    if (t > ms) break;
    g = down ? touch({ ...g, y: g.y + 1, rest: null, fall: t + pace(t) }, t) : lock(g, t);
  }
  return g;
}

export function move(g, ms, dx) {
  g = step(g, ms);
  return !g.over && fits(g, g.r, g.x + dx, g.y) ? touch({ ...g, x: g.x + dx }, ms) : g;
}
// Vướng tường hay vướng gạch thì thử nhích ngang.
export function turn(g, ms) {
  g = step(g, ms);
  const r = (g.r + 1) % 4, dx = g.over ? undefined : [0, -1, 1, -2, 2].find((d) => fits(g, r, g.x + d, g.y));
  return dx === undefined ? g : touch({ ...g, r, x: g.x + dx }, ms);
}
// Rơi thẳng xuống đáy rồi nằm luôn (ANam chốt).
export function drop(g, ms) {
  g = step(g, ms);
  if (g.over || ms - g.born < GUARD) return g;
  let y = g.y;
  while (fits(g, g.r, g.x, y + 1)) y++;
  return lock({ ...g, y }, ms);
}

// Phần cần lưu trên máy: đủ để dựng lại ván từ lúc khối đang rơi mới hiện ra.
export const save = ({ seed, n, cells, score, lines, over, born }) => ({ seed, n, cells, score, lines, over, born });
export function restore(seed, d) {
  const ok = d?.seed === seed && whole(d.n, 1e6) && whole(d.score, 1e7) && whole(d.lines, 1e5) && Number.isFinite(d.born) && d.born >= 0
    && Array.isArray(d.cells) && d.cells.length === W * H && d.cells.every((c) => c === 0 || c === 1);
  return ok ? spawn({ seed, n: d.n, cells: d.cells, score: d.score, lines: d.lines, gone: [], over: d.over === true }, d.born) : open(seed);
}
