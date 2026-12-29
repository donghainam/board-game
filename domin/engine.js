// Luật Dò mìn — thuần logic. ANam chốt: tạm thời 1 người chơi (người khác vào xem / xếp hàng), 10 màn khó dần,
// thắng màn thì chơi màn sau, thua thì chơi lại màn đó; ô mở đầu tiên và 8 ô quanh nó luôn không có mìn;
// chạm ô số đã cắm đủ cờ quanh nó thì mở hết các ô còn lại quanh nó. Có đồng hồ.
// Bảo mật: vị trí mìn chỉ nằm trong state ở máy chủ bàn; viewFor chỉ trả ô đã mở + cờ, hết ván mới lộ mìn.

import { fail } from '../shared/util.js';

// [số cột, số hàng, số mìn] — bàn dọc cho vừa điện thoại, mật độ mìn tăng dần 12% → 21% (em tự quyết).
export const LEVELS = [[8, 8, 8], [9, 9, 10], [9, 12, 15], [10, 14, 22], [10, 16, 28], [12, 16, 34], [12, 18, 40], [14, 20, 52], [16, 22, 66], [16, 30, 99]];
export const LOST = 'min'; // winner khi trúng mìn: không phải id người chơi nào nên không ai được cộng điểm

export function neighbors(w, h, i) {
  const x = i % w, y = (i - x) / w, out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const nx = x + dx, ny = y + dy;
    if ((dx || dy) && nx >= 0 && nx < w && ny >= 0 && ny < h) out.push(ny * w + nx);
  }
  return out;
}

// best: kỷ lục (ms) của người chơi ở màn này, máy chủ bàn đọc từ máy mình truyền vào để hiện cho cả bàn.
export function start(ids, { level = 0, best = null } = {}) {
  const lv = Math.min(Math.max(0, level | 0), LEVELS.length - 1);
  const [w, h, n] = LEVELS[lv];
  // mines = null cho tới lần mở đầu tiên: rải mìn lúc đó, chừa ô đầu và 8 ô quanh nó.
  return { player: ids[0], level: lv, best, w, h, n, mines: null, open: Array(w * h).fill(0), flag: Array(w * h).fill(0), left: w * h - n, startAt: null, pausedAt: null, endAt: null, hit: null, winner: null, points: null };
}

export function layMines(w, h, n, safe, rand = Math.random) {
  const keep = new Set([safe, ...neighbors(w, h, safe)]);
  const pool = [];
  for (let i = 0; i < w * h; i++) if (!keep.has(i)) pool.push(i);
  const mines = Array(w * h).fill(0);
  for (let k = 0; k < n; k++) { const j = k + Math.floor(rand() * (pool.length - k)); [pool[k], pool[j]] = [pool[j], pool[k]]; mines[pool[k]] = 1; }
  return mines;
}

const count = (s, i) => neighbors(s.w, s.h, i).reduce((c, j) => c + s.mines[j], 0);

// Mở các ô (loang khi gặp ô 0). Trả về ô mìn bị mở, nếu có.
function reveal(s, list) {
  const stack = [...list];
  let hit = null;
  while (stack.length) {
    const i = stack.pop();
    if (s.open[i] || s.flag[i]) continue;
    s.open[i] = 1;
    if (s.mines[i]) { hit = i; continue; }
    s.left--;
    if (!count(s, i)) stack.push(...neighbors(s.w, s.h, i));
  }
  return hit;
}

export function apply(s, id, action, now = Date.now(), rand = Math.random) {
  if (s.winner) return fail('Ván đã kết thúc.');
  // Đồng hồ chỉ tính lúc người chơi ở trong trang: rời đi thì ghi pausedAt, quay lại thì dời startAt lên đúng khoảng vắng mặt.
  // Dừng thì ai báo cũng nhận (chủ bàn báo hộ khi người chơi rớt mạng); chạy tiếp thì chỉ người chơi.
  if (action?.type === 'pause') return { ok: true, state: s.startAt == null || s.pausedAt != null ? s : { ...s, pausedAt: now } };
  if (id !== s.player) return fail('Bạn đang xem, không chơi được.');
  if (s.pausedAt != null) s = { ...s, startAt: s.startAt + now - s.pausedAt, pausedAt: null };
  if (action?.type === 'resume') return { ok: true, state: s };
  const i = action?.i;
  if (!Number.isInteger(i) || i < 0 || i >= s.w * s.h) return fail('Ô không hợp lệ.');
  const t = { ...s, open: [...s.open], flag: [...s.flag] };
  if (action.type === 'flag') {
    if (t.open[i]) return fail('Ô này đã mở.');
    t.flag[i] ^= 1;
    return { ok: true, state: t };
  }
  if (action.type !== 'open') return fail('Thao tác không hợp lệ.');
  if (t.flag[i]) return fail('Ô đang cắm cờ, bỏ cờ trước đã.');
  if (!t.mines) { t.mines = layMines(t.w, t.h, t.n, i, rand); t.startAt = now; }
  let list = [i];
  if (t.open[i]) { // mở nhanh: ô số đã cắm đủ cờ quanh nó thì mở các ô còn lại quanh nó
    const around = neighbors(t.w, t.h, i);
    if (around.filter((j) => t.flag[j]).length !== count(t, i)) return fail('Cắm đủ cờ quanh ô này rồi mới mở nhanh được.');
    list = around;
  }
  const hit = reveal(t, list);
  if (hit != null) Object.assign(t, { hit, winner: LOST, points: {}, endAt: now });
  else if (!t.left) Object.assign(t, { winner: s.player, endAt: now });
  return { ok: true, state: t };
}

// Ai cũng xem được bàn (người xem cũng thấy), nhưng chỉ ô đã mở / cờ. cells: 0–8 = ô đã mở, -1 = chưa mở, -2 = cờ.
// Hết ván mới gửi vị trí mìn.
export function viewFor(s, id) {
  const cells = s.open.map((o, i) => (o ? (s.mines[i] ? -1 : count(s, i)) : s.flag[i] ? -2 : -1));
  return {
    player: s.player, me: id === s.player, level: s.level, best: s.best, w: s.w, h: s.h, n: s.n, cells,
    flags: s.flag.reduce((a, b) => a + b, 0), startAt: s.startAt, pausedAt: s.pausedAt ?? null, endAt: s.endAt, winner: s.winner, hit: s.hit,
    mines: s.winner ? s.mines.flatMap((m, i) => (m ? [i] : [])) : null,
  };
}
