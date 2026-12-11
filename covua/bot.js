// Bot Cờ Vua: chỉ nhìn đúng góc nhìn (view) của nó, trả về 1 hành động hợp lệ.
// Có lời xin thì: cho đi lại, không nhận hoà (ANam chốt giữ như cũ). Đi: theo sổ khai cuộc nếu thế cờ còn trong sổ,
// không thì tìm nước bằng shared/search.js theo mức Dễ / Vừa / Khó.
// shortcut: trong cây tìm nước bỏ qua nhập thành (chỉ xét ở nước gốc), lặp thế và luật 50 nước; cần bot mạnh hơn nữa thì thêm.
import { legalMoves, makeMove, attacked, inCheck, pseudo, initialBoard } from './engine.js';
import { search, openingBook, levelOf, MATE } from '../shared/search.js';

const VALUE = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const other = (c) => (c === 'w' ? 'b' : 'w');

// Điểm vị trí theo hàng tính từ phía mình (0 = hàng cuối của mình) và cột; endgame = ít quân lớn.
const center = (r, c) => 3.5 - Math.max(Math.abs(3.5 - r), Math.abs(3.5 - c)); // 0 ở mép, 3 ở 4 ô giữa
function placeScore(t, rr, c, endgame) {
  switch (t) {
    case 'P': return rr * (endgame ? 12 : 6) + (rr >= 2 && (c === 3 || c === 4) ? 15 : 0);
    case 'N': return center(rr, c) * 12 - 15;
    case 'B': return center(rr, c) * 6 + (rr === 0 ? -10 : 0);
    case 'R': return rr === 6 ? 20 : 0;
    case 'Q': return center(rr, c) * 3;
    case 'K': return endgame ? center(rr, c) * 12 : (rr === 0 ? ([1, 2, 6].includes(c) ? 25 : 0) : -25 * rr);
    default: return 0;
  }
}

function evaluate({ b, side }) {
  let big = 0;
  for (const p of b) if (p && 'QR'.includes(p[1])) big += VALUE[p[1]];
  const endgame = big <= 1400;
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p) continue;
    const r = Math.floor(i / 8), rr = p[0] === 'w' ? 7 - r : r;
    const v = VALUE[p[1]] + placeScore(p[1], rr, i % 8, endgame);
    s += p[0] === side ? v : -v;
  }
  return s;
}

export const game = {
  moves({ b, side, ep }) {
    const out = [];
    for (let from = 0; from < 64; from++) {
      if (b[from]?.[0] !== side) continue;
      for (const to of pseudo(b, from, ep)) out.push(b[from][1] === 'P' && (to < 8 || to >= 56) ? { from, to, promo: 'Q' } : { from, to });
    }
    return out;
  },
  play({ b, side }, m) {
    const ep = b[m.from][1] === 'P' && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : null;
    return { b: makeMove(b, m), side: other(side), ep };
  },
  illegal: ({ b, side }) => { const k = b.indexOf(other(side) + 'K'); return k < 0 || attacked(b, k, side); },
  noMoves: ({ b, side }, ply) => (inCheck(b, side) ? -(MATE - ply) : 0),
  evaluate,
  gain: ({ b, ep }, m) => (b[m.to] ? VALUE[b[m.to][1]] * 10 - VALUE[b[m.from][1]] / 10 : b[m.from][1] === 'P' && m.to === ep ? 1000 : 0) + (m.promo ? 8000 : 0),
};

// Sổ khai cuộc, viết theo ô (e2e4 = từ e2 tới e4). Tên dùng cho phần "học khai cuộc" sau này.
const sq = (n) => (8 - Number(n[1])) * 8 + (n.charCodeAt(0) - 97);
export const OPENINGS = [
  ['Khai cuộc Ý', 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6'],
  ['Tây Ban Nha', 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7'],
  ['Scotch', 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 b1c3'],
  ['Sicilian', 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6'],
  ['Phòng thủ Pháp', 'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7'],
  ['Caro-Kann', 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5'],
  ['Gambit Hậu từ chối', 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7'],
  ['Gambit Hậu chấp nhận', 'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6'],
  ['Ấn Độ của Vua', 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8'],
  ['Khai cuộc Anh', 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3'],
].map(([name, line]) => ({ name, moves: line.split(' ').map((t) => ({ from: sq(t.slice(0, 2)), to: sq(t.slice(2, 4)) })) }));
const bookFor = openingBook(OPENINGS, { b: initialBoard(), side: 'w', ep: null }, (p, m) => game.play(p, m), ({ b, side }) => b.join() + side);

export function botAction(v, level = 'Vừa', rng = Math.random) {
  if (v.undoAsk && v.undoAsk !== v.me) return { type: 'undo-yes' };
  if (v.drawAsk && v.drawAsk !== v.me) return { type: 'draw-no' };
  const cfg = levelOf(level);
  const moves = legalMoves(v.board, v.myColor, v.castling, v.ep).filter((m) => !m.promo || m.promo === 'Q');
  const book = bookFor({ b: v.board, side: v.myColor }).filter(({ m }) => moves.some((x) => x.from === m.from && x.to === m.to));
  if (book.length && level !== 'Dễ') return { type: 'move', ...book[Math.floor(rng() * book.length)].m };
  if (rng() < cfg.random) return { type: 'move', ...moves[Math.floor(rng() * moves.length)] };
  return { type: 'move', ...search(game, { b: v.board, side: v.myColor, ep: v.ep }, moves, { ...cfg, rng }) };
}
