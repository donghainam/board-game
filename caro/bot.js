// Bot Cờ ca rô (ANam chốt: chỉ 1 mức Khó). Chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 nước hợp lệ.
// Chấm từng ô trống gần quân (≤ 2 ô) theo hàng quân sẽ tạo ra cho mình (tấn công) và chặn được của đối thủ (phòng thủ),
// giữ ~10 ô tốt nhất rồi tìm sâu dần bằng shared/search.js trong 2 giây. Thắng ngay được thì đi; đối thủ sắp thắng thì chặn.
// shortcut: chỉ đếm hàng quân liền nhau, chưa hiểu thế có ô trống ở giữa (X X _ X X); muốn bot mạnh hơn nữa thì thêm.
import { DIRS, key, lineAt, winLine } from './engine.js';
import { search, MATE } from '../shared/search.js';

const other = (m) => (m === 'x' ? 'o' : 'x');
const WIDTH = 10;

// Giá một hàng quân theo độ dài và số đầu bị chặn (bị chặn cả 2 đầu thì vô dụng, kể cả đủ 5 — luật ANam chốt).
function runValue(len, blocked) {
  if (blocked >= 2) return 0;
  if (len >= 5) return 1e6;
  const open = blocked === 0;
  return [0, open ? 10 : 1, open ? 100 : 10, open ? 1000 : 100, open ? 20000 : 1000][len];
}

// Đặt thử quân `mark` vào ô trống (x, y): tổng giá các hàng nó tạo ra.
function cellValue(st, x, y, mark) {
  const k = key(x, y);
  st[k] = mark;
  let s = 0;
  for (const d of DIRS) { const { cells, blocked } = lineAt(st, x, y, d, mark); s += runValue(cells.length, blocked); }
  delete st[k];
  return s;
}

function candidates({ st, side }) {
  const near = new Map();
  for (const k of Object.keys(st)) {
    const [x, y] = k.split(',').map(Number);
    for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
      const c = key(x + dx, y + dy);
      if (!st[c] && !near.has(c)) near.set(c, { x: x + dx, y: y + dy });
    }
  }
  if (!near.size) return [{ x: 0, y: 0, v: 0 }];
  const scored = [...near.values()].map((m) => ({ ...m, a: cellValue(st, m.x, m.y, side), d: cellValue(st, m.x, m.y, other(side)) }));
  const win = scored.filter((m) => m.a >= 1e6);
  if (win.length) return win.map((m) => ({ ...m, v: m.a }));
  const block = scored.filter((m) => m.d >= 1e6);
  if (block.length) return block.map((m) => ({ ...m, v: m.d })); // đối thủ có ô thắng: buộc chặn
  return scored.map((m) => ({ ...m, v: m.a + m.d * 0.9 })).sort((p, q) => q.v - p.v).slice(0, WIDTH);
}

function evaluate({ st, side }) {
  let s = 0;
  for (const k of Object.keys(st)) {
    const [x, y] = k.split(',').map(Number), mark = st[k];
    for (const [dx, dy] of DIRS) {
      if (st[key(x - dx, y - dy)] === mark) continue; // chỉ đếm mỗi hàng 1 lần, từ quân đầu
      const { cells, blocked } = lineAt(st, x, y, [dx, dy], mark);
      const v = runValue(cells.length, blocked);
      s += mark === side ? v : -v * 1.2; // tới lượt đối thủ thì thế của họ nguy hiểm hơn
    }
  }
  return s;
}

export const game = {
  // Nước vừa rồi đã thắng thì bên đang đi hết nước (thua): noMoves trả điểm thua.
  moves: (p) => (p.last && winLine(p.st, p.last.x, p.last.y) ? [] : candidates(p)),
  play: ({ st, side }, m) => ({ st: { ...st, [key(m.x, m.y)]: side }, side: other(side), last: m }),
  illegal: () => false,
  noMoves: (p, ply) => -(MATE - ply),
  evaluate,
  gain: () => 0, // moves() đã xếp sẵn
  captures: () => [], // ca rô không có ăn quân: ở lá chấm điểm luôn
};

export function botAction(v, level, rng = Math.random, ms = 2000) {
  const p = { st: { ...v.stones }, side: v.myMark, last: null };
  const moves = candidates(p);
  const m = moves.length === 1 ? moves[0] : search(game, p, moves, { ms, margin: 0, rng });
  return { type: 'move', x: m.x, y: m.y };
}
