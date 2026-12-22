// Luật cờ vua — thuần logic. Bàn = mảng 64 ô, chỉ số r*8+c; hàng 0 phía Đen (hàng 8), hàng 7 phía Trắng (hàng 1).
// Quân = màu ('w'|'b') + loại (K vua, Q hậu, R xe, B tượng, N mã, P tốt).
// Nước đi = { from, to, promo? }; promo ('Q'|'R'|'B'|'N') chỉ có khi tốt lên hàng cuối.

import { fail } from '../shared/util.js';

const BACK = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
const PROMOS = ['Q', 'R', 'B', 'N'];
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const KNIGHT = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
// Ô góc xe ban đầu → quyền nhập thành mất đi khi xe rời ô đó hoặc bị ăn tại đó.
const ROOK_RIGHT = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const other = (color) => (color === 'w' ? 'b' : 'w');

export function initialBoard() {
  const b = Array(64).fill(null);
  BACK.forEach((t, c) => { b[c] = 'b' + t; b[56 + c] = 'w' + t; b[8 + c] = 'bP'; b[48 + c] = 'wP'; });
  return b;
}

// Ô sq có bị quân màu `by` khống chế không.
export function attacked(b, sq, by) {
  const r = Math.floor(sq / 8), c = sq % 8;
  const at = (rr, cc) => (inside(rr, cc) ? b[rr * 8 + cc] : null);
  const pr = by === 'w' ? r + 1 : r - 1; // tốt Trắng tấn công lên trên (hàng nhỏ hơn)
  if (at(pr, c - 1) === by + 'P' || at(pr, c + 1) === by + 'P') return true;
  if (KNIGHT.some(([dr, dc]) => at(r + dr, c + dc) === by + 'N')) return true;
  if ([...ORTH, ...DIAG].some(([dr, dc]) => at(r + dr, c + dc) === by + 'K')) return true;
  const ray = (dirs, types) => dirs.some(([dr, dc]) => {
    for (let rr = r + dr, cc = c + dc; inside(rr, cc); rr += dr, cc += dc) {
      const q = b[rr * 8 + cc];
      if (q) return q[0] === by && types.includes(q[1]);
    }
    return false;
  });
  return ray(ORTH, 'RQ') || ray(DIAG, 'BQ');
}

export const inCheck = (b, color) => attacked(b, b.indexOf(color + 'K'), other(color));

// Nước đi theo hình dạng quân (kể cả bắt tốt qua đường), chưa xét bị chiếu, chưa có nhập thành. Bot dùng để tìm nước cho nhanh.
export function pseudo(b, from, ep) {
  const p = b[from];
  const color = p[0], t = p[1];
  const r = Math.floor(from / 8), c = from % 8;
  const out = [];
  const add = (rr, cc) => {
    if (!inside(rr, cc)) return false;
    const q = b[rr * 8 + cc];
    if (!q || q[0] !== color) out.push(rr * 8 + cc);
    return !q;
  };
  const slide = (dirs) => dirs.forEach(([dr, dc]) => {
    for (let rr = r + dr, cc = c + dc; add(rr, cc); rr += dr, cc += dc);
  });
  if (t === 'N') KNIGHT.forEach(([dr, dc]) => add(r + dr, c + dc));
  else if (t === 'K') [...ORTH, ...DIAG].forEach(([dr, dc]) => add(r + dr, c + dc));
  else if (t === 'R') slide(ORTH);
  else if (t === 'B') slide(DIAG);
  else if (t === 'Q') slide([...ORTH, ...DIAG]);
  else if (t === 'P') {
    const f = color === 'w' ? -1 : 1;
    const one = (r + f) * 8 + c;
    if (inside(r + f, c) && !b[one]) {
      out.push(one);
      if (r === (color === 'w' ? 6 : 1) && !b[one + 8 * f]) out.push(one + 8 * f);
    }
    for (const dc of [-1, 1]) {
      if (!inside(r + f, c + dc)) continue;
      const to = (r + f) * 8 + c + dc;
      if ((b[to] && b[to][0] !== color) || to === ep) out.push(to);
    }
  }
  return out;
}

// Bàn sau khi đi nước m (xử lý bắt tốt qua đường, nhập thành, phong cấp).
export function makeMove(b, { from, to, promo }) {
  const n = b.slice();
  const p = n[from];
  if (p[1] === 'P' && from % 8 !== to % 8 && !n[to]) n[Math.floor(from / 8) * 8 + (to % 8)] = null; // bắt tốt qua đường
  if (p[1] === 'K' && Math.abs(to - from) === 2) { // nhập thành: xe nhảy qua vua
    const [rf, rt] = to > from ? [from + 3, from + 1] : [from - 4, from - 1];
    n[rt] = n[rf]; n[rf] = null;
  }
  n[to] = promo ? p[0] + promo : p;
  n[from] = null;
  return n;
}

export function legalMoves(b, color, castling = '', ep = null) {
  const out = [];
  b.forEach((p, from) => {
    if (!p || p[0] !== color) return;
    for (const to of pseudo(b, from, ep)) {
      if (inCheck(makeMove(b, { from, to }), color)) continue;
      if (p[1] === 'P' && (to < 8 || to >= 56)) PROMOS.forEach((promo) => out.push({ from, to, promo }));
      else out.push({ from, to });
    }
  });
  // Nhập thành: còn quyền, ô giữa trống, vua không đang bị chiếu, không đi qua/đến ô bị khống chế.
  const k = color === 'w' ? 60 : 4, foe = other(color);
  const [kSide, qSide] = color === 'w' ? ['K', 'Q'] : ['k', 'q'];
  if (b[k] === color + 'K' && !attacked(b, k, foe)) {
    if (castling.includes(kSide) && b[k + 3] === color + 'R' && !b[k + 1] && !b[k + 2]
      && !attacked(b, k + 1, foe) && !attacked(b, k + 2, foe)) out.push({ from: k, to: k + 2 });
    if (castling.includes(qSide) && b[k - 4] === color + 'R' && !b[k - 1] && !b[k - 2] && !b[k - 3]
      && !attacked(b, k - 1, foe) && !attacked(b, k - 2, foe)) out.push({ from: k, to: k - 2 });
  }
  return out;
}

// Không bên nào chiếu hết được: chỉ còn vua, vua + 1 mã/tượng, hoặc chỉ còn tượng cùng màu ô.
function insufficient(b) {
  const rest = b.map((p, i) => [p, i]).filter(([p]) => p && p[1] !== 'K');
  if (rest.length === 0) return true;
  if (rest.length === 1 && 'BN'.includes(rest[0][0][1])) return true;
  const sqColor = (i) => (Math.floor(i / 8) + i) % 2;
  return rest.every(([p]) => p[1] === 'B') && rest.every(([, i]) => sqColor(i) === sqColor(rest[0][1]));
}

// Khoá so thế cờ cho luật lặp 3 lần: bàn + lượt + quyền nhập thành + ô bắt tốt qua đường (nếu bắt được thật).
function posKey(b, turn, castling, ep, moves) {
  const epLive = ep !== null && moves.some((m) => m.to === ep && b[m.from][1] === 'P');
  return b.map((p) => p || '.').join('') + turn + castling + (epLive ? ep : '-');
}

export function start(ids, { round = 0 } = {}) {
  const [a, b] = ids;
  const [white, black] = round % 2 ? [b, a] : [a, b];
  const board = initialBoard();
  return {
    board, white, black, turn: 'w', castling: 'KQkq', ep: null, half: 0,
    keys: [posKey(board, 'w', 'KQkq', null, [])], last: null, history: [],
    undoAsk: null, drawAsk: null, winner: null, endReason: null,
  };
}

const colorOf = (s, id) => (id === s.white ? 'w' : id === s.black ? 'b' : null);
const idOf = (s, color) => (color === 'w' ? s.white : s.black);
const isSquare = (x) => Number.isInteger(x) && x >= 0 && x < 64;

export function apply(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  const color = colorOf(s, id);
  if (!color) return fail('Bạn đang xem, không đi được.');
  const type = action?.type;
  const asking = s.undoAsk || s.drawAsk;

  if (type === 'resign') return { ok: true, state: { ...s, undoAsk: null, drawAsk: null, winner: idOf(s, other(color)), endReason: 'dau-hang' } };
  if (type === 'draw-ask') {
    if (asking) return fail('Đang chờ trả lời một lời xin khác.');
    return { ok: true, state: { ...s, drawAsk: id } };
  }
  if (type === 'draw-yes' || type === 'draw-no') {
    if (!s.drawAsk || s.drawAsk === id) return fail('Không có lời xin hoà nào cho bạn.');
    if (type === 'draw-no') return { ok: true, state: { ...s, drawAsk: null } };
    return { ok: true, state: { ...s, drawAsk: null, winner: [], endReason: 'thoa-thuan' } };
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
    return { ok: true, state: { ...s, ...prev, history: s.history.slice(0, -1), keys: s.keys.slice(0, -1), undoAsk: null } };
  }
  if (type !== 'move') return fail('Thao tác không hợp lệ.');
  if (asking) return fail('Đang chờ trả lời.');
  if (s.turn !== color) return fail('Chưa tới lượt bạn.');
  const { from, to, promo } = action;
  if (!isSquare(from) || !isSquare(to)) return fail('Nước đi không hợp lệ.');
  const m = legalMoves(s.board, color, s.castling, s.ep).find((x) => x.from === from && x.to === to && x.promo === promo);
  if (!m) return fail(promo === undefined && s.board[from]?.[1] === 'P' && (to < 8 || to >= 56) ? 'Chọn quân để phong cấp.' : 'Nước đi không hợp lệ.');

  const p = s.board[from];
  const board = makeMove(s.board, m);
  const capture = !!s.board[to] || (p[1] === 'P' && from % 8 !== to % 8);
  let castling = s.castling;
  if (p[1] === 'K') castling = castling.replace(color === 'w' ? /[KQ]/g : /[kq]/g, '');
  for (const sq of [from, to]) if (ROOK_RIGHT[sq]) castling = castling.replace(ROOK_RIGHT[sq], '');
  const ep = p[1] === 'P' && Math.abs(to - from) === 16 ? (from + to) / 2 : null;
  const turn = other(color);
  const half = p[1] === 'P' || capture ? 0 : s.half + 1;
  const moves = legalMoves(board, turn, castling, ep);
  const key = posKey(board, turn, castling, ep, moves);
  const next = {
    ...s, board, turn, castling, ep, half, keys: [...s.keys, key], last: { from, to },
    history: [...s.history, { board: s.board, turn: s.turn, castling: s.castling, ep: s.ep, half: s.half, last: s.last }],
  };
  const draw = (reason) => { next.winner = []; next.endReason = reason; }; // hoà: winner rỗng → vẫn là hết ván, không ai được cộng điểm
  if (!moves.length) {
    if (inCheck(board, turn)) { next.winner = id; next.endReason = 'chieu-het'; } else draw('het-nuoc');
  } else if (insufficient(board)) draw('thieu-quan');
  else if (next.keys.filter((k) => k === key).length >= 3) draw('lap-3');
  else if (half >= 100) draw('50-nuoc');
  return { ok: true, state: next };
}

export function viewFor(s, id) {
  const asker = s.undoAsk || s.drawAsk;
  return {
    me: id, board: s.board, white: s.white, black: s.black,
    turn: idOf(s, s.turn), myColor: colorOf(s, id), castling: s.castling, ep: s.ep,
    last: s.last, check: !s.winner && inCheck(s.board, s.turn),
    undoAsk: s.undoAsk, drawAsk: s.drawAsk, canUndo: s.history.length > 0,
    // Người phải trả lời lời xin (để host cho bot trả lời và để table.js biết ai đang bị chờ).
    waitingOn: asker ? [asker === s.white ? s.black : s.white] : [],
    winner: s.winner, endReason: s.endReason,
  };
}
