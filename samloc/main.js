import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { comboTable } from '../shared/combotable.js'; // bàn chơi chung của Tiến Lên miền Nam, miền Bắc, Sâm Lốc
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { newGame, applyAction, forceSkip, viewFor, classify, playError, RANKS } from './engine.js';
import { botAction } from './bot.js';

const REASON = { 'het-bai': 'đánh hết bài', sam: 'báo Sâm thành công', 'chan-sam': 'chặn được Sâm' };

const RULES = [
  ['Rác / Đôi / Sám', '1 / 2 / 3 lá cùng số. Không xét chất: chặn bằng bộ cùng loại, số lớn hơn.'],
  ['Sảnh', 'Từ 3 lá liên tiếp. Heo chỉ đứng đầu sảnh: A-2-3, 2-3-4… (là sảnh nhỏ nhất). Không có K-A-2.'],
  ['Tứ quý', '4 lá cùng số: chặt 1 heo, chặn tứ quý nhỏ hơn.'],
  ['Báo Sâm', 'Đầu ván ai chắc đánh hết bài không bị ai chặn thì báo Sâm và được đi trước. Hết bài: thắng. Bị chặn: người chặn thắng.'],
  ['Báo 1 lá', 'Còn 1 lá thì cả bàn được báo (hiện ☝️ ở ghế).'],
  ['Thắng', 'Ai hết bài trước thắng; người thắng đi trước ván sau.'],
  ['Thứ tự', '3 < 4 < … < K < A < 2.'],
];

const { pc, renderTable } = comboTable({
  ranks: RANKS, rules: RULES, classify,
  error: (v, cards, trick) => playError(v.me.hand, cards, trick),
  seat: (v, id, count) => ({
    flag: v.sam === id ? '🔥' : count === 1 ? '☝️' : null,
    sub: [v.sam === id ? 'báo Sâm' : count === 1 && 'báo 1 lá', v.passed.includes(id) && 'bỏ lượt', v.waitingOn.includes(id) && 'đang nghĩ…'].filter(Boolean).join(' · '),
    ...(v.waitingOn.includes(id) && { cls: 'turn' }),
  }),
  status: (v, text, { me, who }) => (v.sam && !v.passed.includes(me) ? `${who(v.sam)} báo Sâm · ${text}` : text),
  // Hỏi báo Sâm ngay ở hàng nút: lúc này chưa đánh được, và phải thấy hết bài mới quyết được nên không làm khung nổi.
  asking: (v, { who, send, pending }) => (v.turn !== null ? null : {
    center: `Chờ báo Sâm · ${who(v.leader)} đi trước`,
    status: v.asked ? 'Chờ người khác quyết báo Sâm…' : 'Bạn có báo Sâm không?',
    ...(!v.asked && {
      mine: true, note: 'Chắc đánh hết bài mà không ai chặn được thì báo.',
      buttons: [
        el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'sam', yes: false }) }, 'Không'),
        el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'sam', yes: true }) }, '🔥 Báo Sâm')],
    }),
  }),
});

runTable({
  gameCode: 'L', minPlayers: 2, maxPlayers: 5,
  engine: {
    start: (ids, { lastWinner }) => newGame(ids, { leader: lastWinner }),
    apply: applyAction, viewFor, forceSkip,
  },
  renderTable,
  reveal: (v, nameOf) => handRows((v.left || []).map((p) => ({ name: nameOf(p.id), note: p.id === v.winner ? 'thắng' : `còn ${p.hand.length} lá`, cards: p.hand.map((c) => pc(c, { tabindex: -1 })) }))),
  bot: botAction,
  resultOf: (v, nameOf) => ({
    reason: REASON[v.endReason] || '',
    lines: [
      v.endReason === 'chan-sam' ? `${nameOf(v.sam)} báo Sâm hụt (đền)` : null,
      ...(v.left || []).filter((p) => p.id !== v.winner && p.hand.some((c) => c >> 2 === 12))
        .map((p) => `${nameOf(p.id)} thối heo (${p.hand.filter((c) => c >> 2 === 12).length} lá)`),
    ].filter(Boolean),
  }),
});
