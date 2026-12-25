// Luật cờ tướng — thuần logic. Bàn = mảng 90 ô, chỉ số r*9+c; hàng 0 phía Đen, hàng 9 phía Đỏ.
// Quân = màu ('r'|'b') + loại (K tướng, A sĩ, B tượng, N mã, R xe, C pháo, P tốt).

import { fail } from '../shared/util.js';

const BACK = ['R', 'N', 'B', 'A', 'K', 'A', 'B', 'N', 'R'];
const inside = (r, c) => r >= 0 && r < 10 && c >= 0 && c < 9;
const other = (color) => (color === 'r' ? 'b' : 'r');
const inPalace = (color, r, c) => c >= 3 && c <= 5 && (color === 'r' ? r >= 7 : r <= 2);
const ownSide = (color, r) => (color === 'r' ? r >= 5 : r <= 4);

export function initialBoard() {
  const b = Array(90).fill(null);
  BACK.forEach((t, c) => { b[c] = 'b' + t; b[81 + c] = 'r' + t; });
  for (const c of [1, 7]) { b[2 * 9 + c] = 'bC'; b[7 * 9 + c] = 'rC'; }
  for (const c of [0, 2, 4, 6, 8]) { b[3 * 9 + c] = 'bP'; b[6 * 9 + c] = 'rP'; }
  return b;
}

// Nước đi theo hình dạng quân, chưa xét bị chiếu. Bot dùng để tìm nước cho nhanh.
export function pseudo(b, from) {
  const p = b[from];
  const color = p[0], t = p[1];
  const r = Math.floor(from / 9), c = from % 9;
  const out = [];
  const add = (rr, cc) => {
    if (!inside(rr, cc)) return;
    const q = b[rr * 9 + cc];
    if (!q || q[0] !== color) out.push(rr * 9 + cc);
  };
  const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  if (t === 'K') ORTH.forEach(([dr, dc]) => inPalace(color, r + dr, c + dc) && add(r + dr, c + dc));
  else if (t === 'A') DIAG.forEach(([dr, dc]) => inPalace(color, r + dr, c + dc) && add(r + dr, c + dc));
  else if (t === 'B') {
    DIAG.forEach(([dr, dc]) => {
      const rr = r + 2 * dr, cc = c + 2 * dc;
      if (inside(rr, cc) && ownSide(color, rr) && !b[(r + dr) * 9 + c + dc]) add(rr, cc);
    });
  } else if (t === 'N') {
    ORTH.forEach(([dr, dc]) => {
      if (!inside(r + dr, c + dc) || b[(r + dr) * 9 + c + dc]) return; // cản chân mã
      if (dr) { add(r + 2 * dr, c + 1); add(r + 2 * dr, c - 1); } else { add(r + 1, c + 2 * dc); add(r - 1, c + 2 * dc); }
    });
  } else if (t === 'R' || t === 'C') {
    ORTH.forEach(([dr, dc]) => {
      let rr = r + dr, cc = c + dc, jumped = false;
      while (inside(rr, cc)) {
        const q = b[rr * 9 + cc];
        if (!jumped) {
          if (!q) out.push(rr * 9 + cc);
          else if (t === 'R') { if (q[0] !== color) out.push(rr * 9 + cc); break; } else jumped = true;
        } else if (q) { if (q[0] !== color) out.push(rr * 9 + cc); break; }
        rr += dr; cc += dc;
      }
    });
  } else if (t === 'P') {
    const f = color === 'r' ? -1 : 1;
    add(r + f, c);
    if (!ownSide(color, r)) { add(r, c - 1); add(r, c + 1); }
  }
  return out;
}

const kingAt = (b, color) => b.indexOf(color + 'K');

export function kingsFacing(b) {
  const rk = kingAt(b, 'r'), bk = kingAt(b, 'b');
  if (rk < 0 || bk < 0 || rk % 9 !== bk % 9) return false;
  for (let i = bk + 9; i < rk; i += 9) if (b[i]) return false;
  return true;
}

export function inCheck(b, color) {
  const k = kingAt(b, color);
  return b.some((p, i) => p && p[0] !== color && pseudo(b, i).includes(k));
}

const moved = (b, from, to) => { const n = b.slice(); n[to] = n[from]; n[from] = null; return n; };

export function legalMoves(b, color) {
  const out = [];
  b.forEach((p, from) => {
    if (!p || p[0] !== color) return;
    for (const to of pseudo(b, from)) {
      const n = moved(b, from, to);
      if (!kingsFacing(n) && !inCheck(n, color)) out.push({ from, to });
    }
  });
  return out;
}

// Không bên nào còn xe, mã, pháo, tốt thì không ai chiếu bí được: hoà luôn, kẻo ván không bao giờ dứt (bot luôn từ chối hoà).
const LONG = 120; // 60 nước mỗi bên không ăn quân thì hoà, để ván nào cũng có lúc dứt
const harmless = (b) => !b.some((p) => p && 'RNCP'.includes(p[1]));

export function start(ids, { round = 0 } = {}) {
  const [a, b] = ids;
  const [red, black] = round % 2 ? [b, a] : [a, b];
  return { board: initialBoard(), red, black, turn: 'r', last: null, half: 0, history: [], undoAsk: null, drawAsk: null, winner: null, endReason: null };
}

const colorOf = (s, id) => (id === s.red ? 'r' : id === s.black ? 'b' : null);
const idOf = (s, color) => (color === 'r' ? s.red : s.black);
const isSquare = (x) => Number.isInteger(x) && x >= 0 && x < 90;

export function apply(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  const color = colorOf(s, id);
  if (!color) return fail('Bạn đang xem, không đi được.');
  const type = action?.type;
  const asking = s.undoAsk || s.drawAsk; // mỗi lúc chỉ một lời xin
  if (type === 'resign') return { ok: true, state: { ...s, undoAsk: null, drawAsk: null, winner: idOf(s, other(color)), endReason: 'dau-hang' } };
  if (type === 'draw-ask') {
    if (asking) return fail('Đang chờ trả lời một lời xin khác.');
    return { ok: true, state: { ...s, drawAsk: id } };
  }
  if (type === 'draw-yes' || type === 'draw-no') {
    if (!s.drawAsk || s.drawAsk === id) return fail('Không có lời xin hoà nào cho bạn.');
    if (type === 'draw-no') return { ok: true, state: { ...s, drawAsk: null } };
    return { ok: true, state: { ...s, drawAsk: null, winner: [], endReason: 'thoa-thuan' } }; // hoà: winner rỗng → không ai được cộng điểm
  }
  if (type === 'undo-ask') {
    const lastMover = s.history.length ? other(s.turn) : null;
    if (lastMover !== color) return fail('Chỉ người vừa đi mới được xin đi lại.');
    if (asking) return fail('Đang chờ đối thủ trả lời.');
    return { ok: true, state: { ...s, undoAsk: id } };
  }
  if (type === 'undo-yes' || type === 'undo-no') {
    if (!s.undoAsk || s.undoAsk === id) return fail('Không có lời xin đi lại nào cho bạn.');
    if (type === 'undo-no') return { ok: true, state: { ...s, undoAsk: null } };
    const prev = s.history[s.history.length - 1];
    return { ok: true, state: { ...s, ...prev, history: s.history.slice(0, -1), undoAsk: null } };
  }
  if (type !== 'move') return fail('Thao tác không hợp lệ.');
  if (asking) return fail('Đang chờ trả lời.');
  if (s.turn !== color) return fail('Chưa tới lượt bạn.');
  const { from, to } = action;
  if (!isSquare(from) || !isSquare(to)) return fail('Nước đi không hợp lệ.');
  if (!legalMoves(s.board, color).some((m) => m.from === from && m.to === to)) return fail('Nước đi không hợp lệ.');
  const board = moved(s.board, from, to);
  const half = s.board[to] ? 0 : (s.half ?? 0) + 1; // ván lưu từ bản cũ chưa có half
  const next = {
    ...s, board, turn: other(color), last: { from, to }, half,
    history: [...s.history, { board: s.board, turn: s.turn, last: s.last, half: s.half ?? 0 }],
  };
  if (!legalMoves(board, next.turn).length) {
    next.winner = id;
    next.endReason = inCheck(board, next.turn) ? 'chieu-bi' : 'het-nuoc';
  } else if (harmless(board)) { next.winner = []; next.endReason = 'thieu-quan'; }
  else if (half >= LONG) { next.winner = []; next.endReason = '60-nuoc'; }
  return { ok: true, state: next };
}

export function viewFor(s, id) {
  const asker = s.undoAsk || s.drawAsk;
  return {
    me: id, board: s.board, red: s.red, black: s.black,
    turn: idOf(s, s.turn),
    myColor: colorOf(s, id), last: s.last, check: inCheck(s.board, s.turn),
    undoAsk: s.undoAsk, drawAsk: s.drawAsk, canUndo: s.history.length > 0,
    // Người phải trả lời lời xin (để host cho bot trả lời và để table.js biết ai đang bị chờ).
    waitingOn: asker ? [asker === s.red ? s.black : s.red] : [],
    winner: s.winner, endReason: s.endReason,
  };
}
