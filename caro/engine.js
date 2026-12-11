// Luật Cờ ca rô — thuần logic. Bàn không giới hạn: quân lưu theo toạ độ "x,y" (số nguyên, âm cũng được).
// ANam chốt: 5 quân liền nhau (ngang, dọc, chéo) là thắng, nhưng bị quân đối phương chặn cả 2 đầu thì không tính.
// 2 người (X, O), người khác xem / xếp hàng; X đi trước, mỗi ván đổi bên đi trước. Không có xin đi lại, xin hoà, đầu hàng.

import { fail } from '../shared/util.js';

export const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
export const key = (x, y) => x + ',' + y;
const other = (m) => (m === 'x' ? 'o' : 'x');
// Giới hạn toạ độ để dữ liệu lạ từ mạng không làm phình bàn (bàn thực tế chỉ vài chục ô).
const LIMIT = 1000;

// Hàng quân của `mark` đi qua (x, y) theo hướng d: các ô liền nhau + 2 đầu có bị chặn không.
export function lineAt(stones, x, y, [dx, dy], mark) {
  const cells = [[x, y]];
  let a = 1, b = 1;
  while (stones[key(x - a * dx, y - a * dy)] === mark) { cells.unshift([x - a * dx, y - a * dy]); a++; }
  while (stones[key(x + b * dx, y + b * dy)] === mark) { cells.push([x + b * dx, y + b * dy]); b++; }
  const foe = other(mark);
  return { cells, blocked: (stones[key(x - a * dx, y - a * dy)] === foe) + (stones[key(x + b * dx, y + b * dy)] === foe) };
}

// Quân vừa đặt ở (x, y) có làm thắng không: trả các ô của hàng thắng, không thì null.
export function winLine(stones, x, y) {
  const mark = stones[key(x, y)];
  for (const d of DIRS) {
    const { cells, blocked } = lineAt(stones, x, y, d, mark);
    if (cells.length >= 5 && blocked < 2) return cells; // *(em tự quyết: 6 quân trở lên vẫn thắng)*
  }
  return null;
}

export function start(ids, { round = 0 } = {}) {
  const [a, b] = ids;
  const [x, o] = round % 2 ? [b, a] : [a, b];
  return { stones: {}, x, o, turn: 'x', last: null, count: 0, winner: null, endReason: null, line: null };
}

const markOf = (s, id) => (id === s.x ? 'x' : id === s.o ? 'o' : null);

export function apply(s, id, action) {
  if (s.winner) return fail('Ván đã kết thúc.');
  const mark = markOf(s, id);
  if (!mark) return fail('Bạn đang xem, không đi được.');
  if (s.turn !== mark) return fail('Chưa tới lượt bạn.');
  if (action?.type !== 'move') return fail('Thao tác không hợp lệ.');
  const { x, y } = action;
  if (!Number.isInteger(x) || !Number.isInteger(y) || Math.abs(x) > LIMIT || Math.abs(y) > LIMIT) return fail('Ô không hợp lệ.');
  if (s.stones[key(x, y)]) return fail('Ô này đã có quân.');
  const stones = { ...s.stones, [key(x, y)]: mark };
  const line = winLine(stones, x, y);
  return {
    ok: true,
    state: { ...s, stones, turn: other(mark), last: { x, y }, count: s.count + 1, winner: line ? id : null, endReason: line ? 'nam-quan' : null, line },
  };
}

export function viewFor(s, id) {
  return {
    stones: s.stones, x: s.x, o: s.o, myMark: markOf(s, id), turn: s.turn === 'x' ? s.x : s.o,
    last: s.last, count: s.count, winner: s.winner, endReason: s.endReason, line: s.line,
  };
}
