import '../shared/lobby.js'; // chỉ để trình duyệt tải ngay từ đầu: đợi table.js gọi tới thì mạng yếu mở trang chậm thêm 0,25 giây
import { runTable } from '../shared/table.js';
import { comboTable } from '../shared/combotable.js'; // bàn chơi chung của Tiến Lên miền Nam, miền Bắc, Sâm Lốc
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { newGame, applyAction, forceSkip, viewFor, classify, playError, RANKS } from './engine.js';
import { botAction } from './bot.js';

const REASON = { 'het-bai': 'về Nhất, cả bàn chơi tiếp tới khi xếp xong hạng', 'con-lai': 'những người khác đều thối 2 / cháy' };
const PLACE = ['Nhất', 'Nhì', 'Ba', 'Tư'];
// Ghi chú ghế: về hạng mấy, thối 2, cháy (bét)
const fate = (v, id) => (v.done.includes(id) ? `về ${PLACE[v.done.indexOf(id)]}` : v.thoi.includes(id) ? 'thối 2 · bét' : v.chay.includes(id) ? 'cháy · bét' : '');

const RULES = [
  ['Rác', '1 lá. Chặn bằng lá cùng chất lớn hơn; heo (2) đè được mọi rác.'],
  ['Đôi', '2 lá cùng số, cùng màu (2 đỏ hoặc 2 đen; 1 đỏ 1 đen không phải đôi). Chặn bằng đôi lớn hơn cùng màu; đôi heo đè mọi đôi.'],
  ['Sám', '3 lá cùng số. Chặn bằng sám lớn hơn cùng bộ chất (vd 5♠5♣5♦ chỉ chặn bằng 8♠8♣8♦…); sám heo đè mọi sám.'],
  ['Sảnh', 'Từ 3 lá liên tiếp đồng chất, không có heo. Chặn bằng sảnh cùng chất, cùng số lá, lớn hơn.'],
  ['Tứ quý', '4 lá cùng số: chặt heo, đôi heo và tứ quý nhỏ hơn. Không có đôi thông.'],
  ['Về', 'Ai hết bài trước về Nhất, cả bàn đánh tiếp để xếp Nhì, Ba… Không được về bằng heo: đánh xong mà chỉ còn heo là thối 2, về bét.'],
  ['Cháy', 'Có người về mà mình chưa đánh được lá nào: cháy, úp bài, về bét.'],
  ['Thứ tự', '3 < 4 < … < A < 2 · ♠ < ♣ < ♦ < ♥.'],
];

const { pc, renderTable } = comboTable({
  ranks: RANKS, rules: RULES, classify,
  error: (v, cards, trick) => playError(v.me.hand, cards, trick, v.mustInclude),
  seat: (v, id) => ({ ...(fate(v, id) && { sub: fate(v, id) }), ...((v.thoi.includes(id) || v.chay.includes(id)) && { cls: 'dead' }) }),
  status: (v, text, { me }) => (v.done.includes(me) ? `Bạn ${fate(v, me)}! Ngồi xem cả bàn đánh tiếp nhé.`
    : v.chay.includes(me) ? 'Bạn bị cháy (chưa đánh được lá nào khi có người về): úp bài, về bét.'
      : v.thoi.includes(me) ? 'Bạn thối 2 (chỉ còn heo): về bét. Ngồi xem tiếp nhé.' : text),
});

runTable({
  gameCode: 'K', minPlayers: 2, maxPlayers: 4,
  engine: {
    start: (ids, { lastWinner }) => newGame(ids, { leader: lastWinner }),
    apply: applyAction, viewFor, forceSkip,
  },
  renderTable,
  // Kết quả xếp theo hạng: Nhất, Nhì… rồi thối 2 / cháy (bét); kèm bài còn lại
  reveal: (v, nameOf) => handRows((v.ranking || (v.left || []).map((p) => ({ id: p.id }))).map((r, i) => {
    const hand = (v.left || []).find((p) => p.id === r.id)?.hand || [];
    const heo = hand.filter((c) => c >> 2 === 12).length;
    const note = r.bet ? `bét · ${r.bet}` : `${PLACE[i] || ''}${hand.length ? ` · còn ${hand.length} lá` : ''}${heo ? ` · thối heo ${heo} lá` : ''}`;
    return { name: nameOf(r.id), note, cards: hand.map((c) => pc(c, { tabindex: -1 })) };
  })),
  bot: botAction,
  resultOf: (v, nameOf) => ({
    reason: REASON[v.endReason] || '',
    lines: [], // xếp hạng, thối, cháy đã hiện trong khung bài (reveal)
  }),
});
