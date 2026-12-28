import '../shared/lobby.js'; // chỉ để trình duyệt tải ngay từ đầu: đợi table.js gọi tới thì mạng yếu mở trang chậm thêm 0,25 giây
import { runTable } from '../shared/table.js';
import { comboTable } from '../shared/combotable.js'; // bàn chơi chung của Tiến Lên miền Nam, miền Bắc, Sâm Lốc
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { newGame, applyAction, forceSkip, viewFor, classify, canBeat, label, RANKS } from './engine.js';
import { botAction } from './bot.js';

const REASON = {
  'het-bai': 'đánh hết bài', 'sanh-rong': 'tới trắng: sảnh rồng', 'tu-quy-2': 'tới trắng: tứ quý heo',
  '6-doi': 'tới trắng: 6 đôi', '5-doi-thong': 'tới trắng: 5 đôi thông',
};

const RULES = [
  ['Rác', '1 lá bất kỳ.'], ['Đôi / Sám', '2 / 3 lá cùng số.'], ['Sảnh', 'Từ 3 lá liên tiếp, không có 2 (heo).'],
  ['Đôi thông', 'Từ 3 đôi liên tiếp, không có heo.'], ['Tứ quý', '4 lá cùng số.'],
  ['Chặn', 'Cùng loại, cùng số lá và lớn hơn (số trước, chất sau: ♠ < ♣ < ♦ < ♥).'],
  ['Chặt heo', '3 đôi thông chặt 1 heo · Tứ quý chặt heo, đôi heo, 3 đôi thông · 4 đôi thông chặt tất cả.'],
  ['Tới trắng', 'Sảnh rồng (3→A), tứ quý heo, 6 đôi, 5 đôi thông: thắng ngay.'],
  ['Bỏ lượt', 'Đã bỏ thì hết quyền trong vòng đó; ai cũng bỏ thì người đánh cuối mở vòng mới.'],
];

const { pc, renderTable } = comboTable({
  ranks: RANKS, rules: RULES, classify,
  error: (v, cards, trick) => {
    const combo = classify(cards);
    if (!combo) return 'Bộ bài không hợp lệ.';
    if (v.mustInclude !== null && !cards.includes(v.mustInclude)) return `Lượt đầu phải có lá ${label(v.mustInclude)}.`;
    return canBeat(combo, trick) ? null : 'Không chặn được bộ trên bàn.';
  },
});

runTable({
  gameCode: 'T', minPlayers: 2, maxPlayers: 4,
  engine: {
    start: (ids, { lastWinner }) => newGame(ids, { leader: lastWinner }),
    apply: applyAction, viewFor, forceSkip,
  },
  renderTable,
  reveal: (v, nameOf) => handRows((v.left || []).map((p) => ({ name: nameOf(p.id), note: `${p.id === v.winner ? 'thắng' : `còn ${p.hand.length} lá`}${v.points ? ` · ${v.points[p.id] > 0 ? '+' : v.points[p.id] < 0 ? '−' : ''}${Math.abs(v.points[p.id])} điểm` : ''}`, cards: p.hand.map((c) => pc(c, { tabindex: -1 })) }))),
  bot: botAction, scoreTitle: 'Tổng điểm',
  resultOf: (v, nameOf) => ({ reason: REASON[v.endReason] || '', lines: v.notes.map((n) => `${nameOf(n.id)} ${n.text}`) }),
});
