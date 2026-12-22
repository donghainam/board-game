// Ván đua dùng chung cho Ghép ảnh, Nối thú — thuần logic: cả phòng nhận cùng một đề, mỗi người giải trên máy mình.
// Có người xong thì những người còn lại chơi tiếp để xếp hạng; ván hết khi không còn ai đang chơi.
// Máy chủ bàn chỉ giữ hạt giống + ai xong / bỏ cuộc, nên tin "xong" là tin nhau.

import { fail } from './util.js';

export const NONE = 'bo'; // winner khi ai cũng bỏ cuộc: không phải id người chơi nào nên không ai được cộng điểm

// extra: phần riêng của từng game (mức khó, ảnh…)
export const startRace = (ids, startAt, extra) => ({ ids, ...extra, seed: Math.floor(Math.random() * 2 ** 32), startAt, done: [], quit: [], winner: null });

const playing = (s) => s.ids.filter((id) => !s.quit.includes(id) && !s.done.some((d) => d.id === id));

function settle(s) {
  if (playing(s).length) return s;
  return s.done.length ? { ...s, winner: s.done[0].id } : { ...s, winner: NONE, points: {} };
}

export function apply(s, id, action, now = Date.now()) {
  if (s.winner) return fail('Ván đã kết thúc.');
  if (s.done.some((d) => d.id === id)) return { ok: true, state: s }; // máy người chơi gửi lại vì chưa thấy trả lời
  if (!playing(s).includes(id)) return fail('Bạn không còn trong ván này.');
  if (action?.type === 'quit') return { ok: true, state: settle({ ...s, quit: [...s.quit, id] }) };
  if (action?.type !== 'done') return fail('Thao tác không hợp lệ.');
  if (now < s.startAt) return fail('Chưa tới giờ bắt đầu.');
  return { ok: true, state: settle({ ...s, done: [...s.done, { id, ms: now - s.startAt }] }) };
}

// Chủ bàn bỏ qua người đang offline: tính như bỏ cuộc.
export const forceSkip = (s, ids) => settle({ ...s, quit: [...s.quit, ...playing(s).filter((id) => ids.includes(id))] });

export const viewFor = (s, id) => (s.ids.includes(id) ? { ...s, waitingOn: playing(s) } : null);

export const fmt = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`; };
export const rankLines = (v, nameOf) => [...v.done.map((d, i) => `Hạng ${i + 1}: ${nameOf(d.id)} (${fmt(d.ms)})`), ...v.quit.map((id) => `Bỏ cuộc: ${nameOf(id)}`)];
