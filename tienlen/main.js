import { cardArt } from '../shared/playingcard.js'; // mặt lá bài tây (SVG dùng chung)
import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { deckPile, dealFx } from '../shared/deal.js'; // chồng bài giữa bàn + hiệu ứng chia / bốc bài
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { handOrder, dragAttrs } from '../shared/handsort.js'; // kéo thả để xếp bài trên tay
import * as handsort from '../shared/handsort.js'; // nút Xếp lấy kiểu namespace: handsort.js bản cũ trong cache chưa có thì chỉ ẩn nút
const sortButton = handsort.sortButton || (() => null);
import { turnText } from '../shared/turntext.js'; // dòng trạng thái: đi trước hay đang chặn bộ gì
import { suggest, suggestRun } from '../shared/suggest.js'; // chạm lá đầu tiên thì tự rút cả bộ đánh được; còn 1 lá thì chạm lá khác số rút sảnh
import { newGame, applyAction, forceSkip, viewFor, classify, canBeat, RANKS, SUITS } from './engine.js';
import { botAction } from './bot.js';

const REASON = {
  'het-bai': 'đánh hết bài', 'sanh-rong': 'tới trắng: sảnh rồng', 'tu-quy-2': 'tới trắng: tứ quý heo',
  '6-doi': 'tới trắng: 6 đôi', '5-doi-thong': 'tới trắng: 5 đôi thông',
};

let selected = new Set();

const pc = (c, attrs = {}) => el('button', { class: 'pc' + ((c & 3) >= 2 ? ' red' : ''), 'aria-label': RANKS[c >> 2] + ' ' + SUITS[c & 3], ...attrs },
  cardArt(RANKS[c >> 2], c & 3));

const RULES = [
  ['Rác', '1 lá bất kỳ.'], ['Đôi / Sám', '2 / 3 lá cùng số.'], ['Sảnh', 'Từ 3 lá liên tiếp, không có 2 (heo).'],
  ['Đôi thông', 'Từ 3 đôi liên tiếp, không có heo.'], ['Tứ quý', '4 lá cùng số.'],
  ['Chặn', 'Cùng loại, cùng số lá và lớn hơn (số trước, chất sau: ♠ < ♣ < ♦ < ♥).'],
  ['Chặt heo', '3 đôi thông chặt 1 heo · Tứ quý chặt heo, đôi heo, 3 đôi thông · 4 đôi thông chặt tất cả.'],
  ['Tới trắng', 'Sảnh rồng (3→A), tứ quý heo, 6 đôi, 5 đôi thông: thắng ngay.'],
  ['Bỏ lượt', 'Đã bỏ thì hết quyền trong vòng đó; ai cũng bỏ thì người đánh cuối mở vòng mới.'],
];

function renderTable(v, { me, fresh, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
  selected = new Set(fresh ? [] : [...selected].filter((c) => v.me.hand.includes(c)));
  const myTurn = v.turn === me;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const count = Object.fromEntries(v.others.map((o) => [o.id, o.count]));
  count[me] = v.me.hand.length;
  dealFx({ order: v.order, me, counts: count, logs: v.logs });

  const seat = (id) => [
    seatFace(avatarOf?.(id), v.order.indexOf(id), el('span', { class: 'rt-cnt', role: 'img', 'aria-label': `${count[id]} lá` }, `🂠${count[id]}`)),
    el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
    el('div', { class: 'rt-sub' }, v.passed.includes(id) ? 'bỏ lượt' : ''),
  ];
  const seatAttrs = (id) => ({ cls: v.turn === id ? 'turn' : '' });
  const center = v.trick
    ? [el('div', { class: 'cards' }, v.trick.cards.map((c) => pc(c, { tabindex: -1 }))), el('div', { class: 'msg' }, `${who(v.trick.by)} vừa đánh`)]
    : [el('div', { class: 'msg' }, `Vòng mới · ${myTurn ? 'bạn' : nameOf(v.turn)} được đi trước`)];

  const name = (c) => RANKS[c >> 2] + SUITS[c & 3];
  let statusText = myTurn ? turnText(v.trick, v.trick && classify(v.trick.cards)?.type, name) : `Đang chờ ${nameOf(v.turn)}…`;
  if (myTurn && v.mustInclude !== null) statusText += ` (phải có lá ${RANKS[v.mustInclude >> 2]}${SUITS[v.mustInclude & 3]})`;
  if (v.passed.includes(me)) statusText = 'Bạn đã bỏ lượt vòng này';
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);

  // Lý do bộ đang chọn không đánh được (null = được); dùng cho gợi ý chọn bài, dòng báo dưới tay bài và khoá nút Đánh (như miền Bắc).
  const err = (cards) => {
    const cb = classify(cards);
    if (!cb) return 'Bộ bài không hợp lệ.';
    if (v.mustInclude !== null && !cards.includes(v.mustInclude)) return `Lượt đầu phải có lá ${name(v.mustInclude)}.`;
    return canBeat(cb, v.trick && classify(v.trick.cards)) ? null : 'Không chặn được bộ trên bàn.';
  };
  const hand = fanHand(handOrder(v.me.hand, fresh).map((c) => pc(c, { ...dragAttrs(c, rerender),
    class: 'pc' + ((c & 3) >= 2 ? ' red' : '') + (selected.has(c) ? ' sel' : ''),
    'aria-pressed': selected.has(c) ? 'true' : 'false',
    onclick: () => {
      const run = selected.size === 1 && !selected.has(c) && suggestRun(v.me.hand, [...selected][0], c, err, classify);
      if (!selected.size) suggest(v.me.hand, c, v.trick?.cards || null, err, classify).forEach((x) => selected.add(x));
      else if (run) run.forEach((x) => selected.add(x));
      else selected.has(c) ? selected.delete(c) : selected.add(c);
      rerender();
    },
  })), 46);

  const bad = selected.size ? err([...selected]) : null;
  const info = bad ? el('small', { class: 'muted', style: 'text-align:center' }, bad) : null;
  const actions = el('div', { class: 'actions' },
    el('button', { class: 'btn', disabled: !myTurn || !v.trick || pending, onclick: () => send({ type: 'pass' }) }, 'Bỏ lượt'),
    el('button', { class: 'btn', disabled: !selected.size, onclick: () => { selected.clear(); rerender(); } }, 'Bỏ chọn'),
    el('button', { class: 'btn btn-primary', disabled: !myTurn || !selected.size || !!bad || pending,
      onclick: () => { const cards = [...selected]; selected.clear(); send({ type: 'play', cards }); } }, 'Đánh'));

  const left = { icon: '📖', title: 'Luật', body: RULES.map(([n, d]) => el('div', { class: 'chr' }, el('b', {}, n), el('small', {}, d))) };
  const table = roundTable({ order: v.order, me, seat, seatAttrs, center });
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)], ctrl: endPanel ? [endPanel] : [el('div', { class: 'row', style: 'justify-content:center;flex-wrap:nowrap' }, status, sortButton(v.me.hand, rerender, { classify })), hand, info, actions].filter(Boolean) })] })];
}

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
