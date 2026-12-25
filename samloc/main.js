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

const REASON = { 'het-bai': 'đánh hết bài', sam: 'báo Sâm thành công', 'chan-sam': 'chặn được Sâm' };

let selected = new Set(); // chạm lá để chọn (lá rút lên), bấm Đánh mới đánh

const pc = (c, attrs = {}) => el('button', { class: 'pc' + ((c & 3) >= 2 ? ' red' : ''), 'aria-label': RANKS[c >> 2] + ' ' + SUITS[c & 3], ...attrs },
  cardArt(RANKS[c >> 2], c & 3));

const RULES = [
  ['Rác / Đôi / Sám', '1 / 2 / 3 lá cùng số. Không xét chất: chặn bằng bộ cùng loại, số lớn hơn.'],
  ['Sảnh', 'Từ 3 lá liên tiếp. Heo chỉ đứng đầu sảnh: A-2-3, 2-3-4… (là sảnh nhỏ nhất). Không có K-A-2.'],
  ['Tứ quý', '4 lá cùng số: chặt 1 heo, chặn tứ quý nhỏ hơn.'],
  ['Báo Sâm', 'Đầu ván ai chắc đánh hết bài không bị ai chặn thì báo Sâm và được đi trước. Hết bài: thắng. Bị chặn: người chặn thắng.'],
  ['Báo 1 lá', 'Còn 1 lá thì cả bàn được báo (hiện ☝️ ở ghế).'],
  ['Thắng', 'Ai hết bài trước thắng; người thắng đi trước ván sau.'],
  ['Thứ tự', '3 < 4 < … < K < A < 2.'],
];

function renderTable(v, { me, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
  selected = new Set([...selected].filter((c) => v.me.hand.includes(c)));
  const myTurn = v.turn === me;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const count = Object.fromEntries(v.others.map((o) => [o.id, o.count]));
  count[me] = v.me.hand.length;
  dealFx({ order: v.order, me, counts: count, logs: v.logs });

  const seat = (id) => [
    seatFace(avatarOf?.(id), v.order.indexOf(id), el('span', { class: 'rt-cnt', role: 'img', 'aria-label': `${count[id]} lá` }, `🂠${count[id]}`),
      v.sam === id ? el('span', { class: 'rt-flag' }, '🔥') : count[id] === 1 ? el('span', { class: 'rt-flag' }, '☝️') : null),
    el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
    el('div', { class: 'rt-sub' }, [v.sam === id ? 'báo Sâm' : count[id] === 1 && 'báo 1 lá',
      v.passed.includes(id) && 'bỏ lượt', v.waitingOn.includes(id) && 'đang nghĩ…'].filter(Boolean).join(' · ')),
  ];
  const seatAttrs = (id) => ({ cls: v.turn === id || v.waitingOn.includes(id) ? 'turn' : '' });
  const center = v.trick
    ? [el('div', { class: 'cards' }, v.trick.cards.map((c) => pc(c, { tabindex: -1 }))), el('div', { class: 'msg' }, `${who(v.trick.by)} vừa đánh`)]
    : [el('div', { class: 'msg' }, v.turn ? `Vòng mới · ${myTurn ? 'bạn' : nameOf(v.turn)} được đi trước` : `Chờ báo Sâm · ${who(v.leader)} đi trước`)];

  let statusText = v.turn === null ? (v.asked ? 'Chờ người khác quyết báo Sâm…' : 'Bạn có báo Sâm không?')
    : myTurn ? turnText(v.trick, v.trick && classify(v.trick.cards)?.type, (c) => RANKS[c >> 2] + SUITS[c & 3]) : `Đang chờ ${nameOf(v.turn)}…`;
  if (v.sam) statusText = `${who(v.sam)} báo Sâm · ` + statusText;
  if (v.passed.includes(me)) statusText = 'Bạn đã bỏ lượt vòng này';
  const status = el('div', { class: 'status' + (myTurn || !v.asked ? ' me' : ''), role: 'status' }, statusText);

  const hand = fanHand(handOrder(v.me.hand).map((c) => pc(c, { ...dragAttrs(c, rerender),
    class: 'pc' + ((c & 3) >= 2 ? ' red' : '') + (selected.has(c) ? ' sel' : ''),
    'aria-pressed': selected.has(c) ? 'true' : 'false',
    onclick: () => {
      const err = (cards) => playError(v.me.hand, cards, v.trick && classify(v.trick.cards));
      const run = selected.size === 1 && !selected.has(c) && suggestRun(v.me.hand, [...selected][0], c, err, classify);
      if (!selected.size) suggest(v.me.hand, c, v.trick?.cards || null, err, classify).forEach((x) => selected.add(x));
      else if (run) run.forEach((x) => selected.add(x));
      else selected.has(c) ? selected.delete(c) : selected.add(c);
      rerender();
    },
  })), 46);

  const err = selected.size ? playError(v.me.hand, [...selected], v.trick && classify(v.trick.cards)) : null;
  const info = selected.size && err ? el('small', { class: 'muted', style: 'text-align:center' }, err) : null;
  const actions = el('div', { class: 'actions' },
    el('button', { class: 'btn', disabled: !myTurn || !v.trick || pending, onclick: () => send({ type: 'pass' }) }, 'Bỏ lượt'),
    el('button', { class: 'btn', disabled: !selected.size, onclick: () => { selected.clear(); rerender(); } }, 'Bỏ chọn'),
    el('button', { class: 'btn btn-primary', disabled: !myTurn || !selected.size || !!err || pending,
      onclick: () => { const cards = [...selected]; selected.clear(); send({ type: 'play', cards }); } }, 'Đánh'));
  // Hỏi báo Sâm là khung nổi: lúc này chưa ai đánh nên không che nút nào đang cần bấm.
  const ask = !v.asked ? el('div', { class: 'card-tile stack', style: 'align-items:center' },
    el('b', {}, 'Báo Sâm?'), el('small', {}, 'Chắc đánh hết bài mà không ai chặn được thì báo.'),
    el('div', { class: 'actions' },
      el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'sam', yes: false }) }, 'Không'),
      el('button', { class: 'btn btn-primary', disabled: pending, onclick: () => send({ type: 'sam', yes: true }) }, '🔥 Báo Sâm'))) : null;

  const left = { icon: '📖', title: 'Luật', body: RULES.map(([n, d]) => el('div', { class: 'chr' }, el('b', {}, n), el('small', {}, d))) };
  const table = roundTable({ order: v.order, me, seat, seatAttrs, center });
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)], ctrl: endPanel ? [endPanel] : [el('div', { class: 'row', style: 'justify-content:center;flex-wrap:nowrap' }, status, sortButton(v.me.hand, rerender, { classify })), hand, info, actions].filter(Boolean), pops: ask && !endPanel ? [ask] : [] })] })];
}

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
