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
import { newGame, applyAction, forceSkip, viewFor, classify, playError, RANKS, SUITS } from './engine.js';
import { botAction } from './bot.js';

const REASON = { 'het-bai': 'về Nhất, cả bàn chơi tiếp tới khi xếp xong hạng', 'con-lai': 'những người khác đều thối 2 / cháy' };
const thoiOf = (v) => v.thoi || []; // engine bản cũ trong cache chưa có thoi / chay / done
const chayOf = (v) => v.chay || [];
const PLACE = ['Nhất', 'Nhì', 'Ba', 'Tư'];
// Ghi chú ghế: về hạng mấy, thối 2, cháy (bét)
const fate = (v, id) => ((v.done || []).includes(id) ? `về ${PLACE[v.done.indexOf(id)]}` : thoiOf(v).includes(id) ? 'thối 2 · bét' : chayOf(v).includes(id) ? 'cháy · bét' : '');

let selected = new Set(); // chạm lá để chọn (lá rút lên), bấm Đánh mới đánh

const pc = (c, attrs = {}) => el('button', { class: 'pc' + ((c & 3) >= 2 ? ' red' : ''), 'aria-label': RANKS[c >> 2] + ' ' + SUITS[c & 3], ...attrs },
  cardArt(RANKS[c >> 2], c & 3));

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
    el('div', { class: 'rt-sub' }, fate(v, id) || (v.passed.includes(id) ? 'bỏ lượt' : '')),
  ];
  const seatAttrs = (id) => ({ cls: thoiOf(v).includes(id) || chayOf(v).includes(id) ? 'dead' : v.turn === id ? 'turn' : '' });
  const center = v.trick
    ? [el('div', { class: 'cards' }, v.trick.cards.map((c) => pc(c, { tabindex: -1 }))), el('div', { class: 'msg' }, `${who(v.trick.by)} vừa đánh`)]
    : [el('div', { class: 'msg' }, `Vòng mới · ${myTurn ? 'bạn' : nameOf(v.turn)} được đi trước`)];

  let statusText = myTurn ? turnText(v.trick, v.trick && classify(v.trick.cards)?.type, (c) => RANKS[c >> 2] + SUITS[c & 3]) : `Đang chờ ${nameOf(v.turn)}…`;
  if (myTurn && v.mustInclude !== null) statusText += ` (phải có lá ${RANKS[v.mustInclude >> 2]}${SUITS[v.mustInclude & 3]})`;
  if (v.passed.includes(me)) statusText = 'Bạn đã bỏ lượt vòng này';
  if (thoiOf(v).includes(me)) statusText = 'Bạn thối 2 (chỉ còn heo): về bét. Ngồi xem tiếp nhé.';
  if (chayOf(v).includes(me)) statusText = 'Bạn bị cháy (chưa đánh được lá nào khi có người về): úp bài, về bét.';
  if ((v.done || []).includes(me)) statusText = `Bạn ${fate(v, me)}! Ngồi xem cả bàn đánh tiếp nhé.`;
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);

  const hand = fanHand(handOrder(v.me.hand, fresh).map((c) => pc(c, { ...dragAttrs(c, rerender),
    class: 'pc' + ((c & 3) >= 2 ? ' red' : '') + (selected.has(c) ? ' sel' : ''),
    'aria-pressed': selected.has(c) ? 'true' : 'false',
    onclick: () => {
      const err = (cards) => playError(v.me.hand, cards, v.trick && classify(v.trick.cards), v.mustInclude);
      const run = selected.size === 1 && !selected.has(c) && suggestRun(v.me.hand, [...selected][0], c, err, classify);
      if (!selected.size) suggest(v.me.hand, c, v.trick?.cards || null, err, classify).forEach((x) => selected.add(x));
      else if (run) run.forEach((x) => selected.add(x));
      else selected.has(c) ? selected.delete(c) : selected.add(c);
      rerender();
    },
  })), 46);

  const err = selected.size ? playError(v.me.hand, [...selected], v.trick && classify(v.trick.cards), v.mustInclude) : null;
  const info = selected.size && err ? el('small', { class: 'muted', style: 'text-align:center' }, err) : null;
  const canPass = myTurn && !!v.trick;
  const actions = el('div', { class: 'actions' },
    el('button', { class: 'btn', disabled: !canPass || pending, onclick: () => send({ type: 'pass' }) }, 'Bỏ lượt'),
    el('button', { class: 'btn', disabled: !selected.size, onclick: () => { selected.clear(); rerender(); } }, 'Bỏ chọn'),
    el('button', { class: 'btn btn-primary', disabled: !myTurn || !selected.size || !!err || pending,
      onclick: () => { const cards = [...selected]; selected.clear(); send({ type: 'play', cards }); } }, 'Đánh'));

  const left = { icon: '📖', title: 'Luật', body: RULES.map(([n, d]) => el('div', { class: 'chr' }, el('b', {}, n), el('small', {}, d))) };
  const table = roundTable({ order: v.order, me, seat, seatAttrs, center });
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)], ctrl: endPanel ? [endPanel] : [el('div', { class: 'row', style: 'justify-content:center;flex-wrap:nowrap' }, status, sortButton(v.me.hand, rerender, { classify })), hand, info, actions].filter(Boolean) })] })];
}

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
