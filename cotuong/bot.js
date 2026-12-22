// Bot Cờ tướng: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Người chơi xin đi lại thì bot luôn đồng ý, xin hoà thì luôn từ chối (như cờ vua). Đi: theo sổ khai cuộc nếu thế cờ còn trong sổ,
// không thì tìm nước bằng shared/search.js theo mức Dễ / Vừa / Khó.
// shortcut: không xét luật cấm chiếu dai / đuổi dai (repo chưa có luật này); bot có thể lặp nước khi thế cân bằng.
import { legalMoves, inCheck, kingsFacing, pseudo, initialBoard } from './engine.js';
import { search, openingBook, levelOf, MATE } from '../shared/search.js';

const VALUE = { K: 0, R: 900, C: 450, N: 400, B: 200, A: 200, P: 100 };
const other = (c) => (c === 'r' ? 'b' : 'r');

// Điểm vị trí theo hàng tính từ phía mình (0 = hàng cuối của mình) và cột.
function placeScore(t, rr, c) {
  const mid = 4 - Math.abs(4 - c); // 0 ở mép, 4 ở cột giữa
  switch (t) {
    case 'P': return rr >= 5 ? 100 + (rr <= 8 ? rr * 10 : 30) + mid * 10 : 0; // qua sông đáng gấp đôi, càng gần cung càng quý
    case 'N': return rr * 8 + mid * 6;
    case 'C': return (c === 4 ? 20 : 0) + (rr === 2 ? 10 : 0);
    case 'R': return rr >= 3 ? 20 : 0;
    default: return 0;
  }
}

function evaluate({ b, side }) {
  let s = 0;
  for (let i = 0; i < 90; i++) {
    const p = b[i];
    if (!p) continue;
    const r = Math.floor(i / 9), rr = p[0] === 'r' ? 9 - r : r;
    const v = VALUE[p[1]] + placeScore(p[1], rr, i % 9);
    s += p[0] === side ? v : -v;
  }
  return s;
}

export const game = {
  moves({ b, side }) {
    const out = [];
    for (let from = 0; from < 90; from++) if (b[from]?.[0] === side) for (const to of pseudo(b, from)) out.push({ from, to });
    return out;
  },
  play({ b, side }, m) { const n = b.slice(); n[m.to] = n[m.from]; n[m.from] = null; return { b: n, side: other(side) }; },
  illegal: ({ b, side }) => kingsFacing(b) || b.indexOf(other(side) + 'K') < 0 || inCheck(b, other(side)),
  noMoves: (p, ply) => -(MATE - ply), // luật repo: hết nước là thua, kể cả khi không bị chiếu
  evaluate,
  gain: ({ b }, m) => (b[m.to] ? VALUE[b[m.to][1]] * 10 - VALUE[b[m.from][1]] / 10 + (b[m.to][1] === 'K' ? 1e5 : 0) : 0),
};

// Sổ khai cuộc, mỗi nước viết "hàng cột hàng cột" theo chỉ số bàn (hàng 0 phía Đen, hàng 9 phía Đỏ; cột 0 bên trái Đỏ).
// Tên theo cách gọi quen của người chơi Việt; dùng cho phần "học khai cuộc" sau này.
export const OPENINGS = [
  ['Pháo đầu đối Bình phong mã', '7774 0726 9776 0122 9897 0807'],
  ['Pháo đầu đối Thuận pháo', '7774 2724 9776 0726 9897 0807'],
  ['Pháo đầu đối Nghịch pháo', '7774 2124 9776 0122 9897 0001'],
  ['Phi tượng cuộc', '9674 0726 9776 3646 9897 0807'],
  ['Tiến tốt cuộc', '6656 3646 9776 0726 9897 0807'],
  ['Khởi mã cuộc', '9776 3646 6656 0726'],
].map(([name, line]) => ({ name, moves: line.split(' ').map((t) => ({ from: +t[0] * 9 + +t[1], to: +t[2] * 9 + +t[3] })) }));
const bookFor = openingBook(OPENINGS, { b: initialBoard(), side: 'r' }, (p, m) => game.play(p, m), ({ b, side }) => b.join() + side);

export function botAction(v, level = 'Vừa', rng = Math.random) {
  if (v.undoAsk && v.undoAsk !== v.me) return { type: 'undo-yes' };
  if (v.drawAsk && v.drawAsk !== v.me) return { type: 'draw-no' };
  const cfg = levelOf(level);
  const moves = legalMoves(v.board, v.myColor);
  const book = bookFor({ b: v.board, side: v.myColor }).filter(({ m }) => moves.some((x) => x.from === m.from && x.to === m.to));
  if (book.length && level !== 'Dễ') return { type: 'move', ...book[Math.floor(rng() * book.length)].m };
  if (rng() < cfg.random) return { type: 'move', ...moves[Math.floor(rng() * moves.length)] };
  return { type: 'move', ...search(game, { b: v.board, side: v.myColor }, moves, { ...cfg, rng }) };
}
