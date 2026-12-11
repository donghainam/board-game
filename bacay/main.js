import { cardArt } from '../shared/playingcard.js'; // mặt lá bài tây (SVG dùng chung)
import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { dealFx } from '../shared/deal.js'; // hiệu ứng chia bài từ giữa bàn
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { newGame, applyAction, forceSkip, viewFor, nextTimer, onTimer, FLIP_MS, RANKS, SUITS } from './engine.js';
import { botAction } from './bot.js';

const pc = (c, attrs = {}) => (c === null
  ? el('button', { class: 'pc back', 'aria-label': 'Lá úp, chạm để lật', ...attrs })
  : el('button', { class: 'pc' + ((c & 3) >= 2 ? ' red' : ''), 'aria-label': RANKS[c >> 2] + ' ' + SUITS[c & 3], ...attrs },
    cardArt(RANKS[c >> 2], c & 3)));

const RULES = [
  ['Nút', 'A = 1, 2–9 theo số, 10/J/Q/K = 0. Cộng 3 lá, lấy hàng đơn vị: 9 nút to nhất, 0 là bù.'],
  ['Ba tây', '3 lá đều là J/Q/K: ăn mọi số nút.'],
  ['Nhà cái', 'Mỗi người so với cái: hơn +1 điểm, kém −1 điểm, bằng thì hoà. Cái xoay vòng mỗi ván.'],
  ['Lật bài', `Chạm từng lá để lật. Hết ${FLIP_MS / 1000} giây máy tự lật hộ.`],
];

function renderTable(v, { me, nameOf, avatarOf, online, send, pending, hostNow, rerender, endPanel }) {
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  dealFx({ order: v.order, me, counts: Object.fromEntries(v.order.map((id) => [id, 3])), logs: v.logs });

  const seat = (id) => [
    seatFace(avatarOf?.(id), v.order.indexOf(id), id === v.dealer ? el('span', { class: 'rt-cnt' }, '🎰 cái') : null),
    el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
    el('div', { class: 'rt-sub' }, v.flipped[id] === 3 ? 'đã lật' : `lật ${v.flipped[id]}/3`),
  ];
  const seatAttrs = (id) => ({ cls: v.waitingOn.includes(id) ? 'turn' : '' });
  const elapsed = Math.max(0, FLIP_MS - (v.deadline - hostNow()));
  const center = [el('div', { class: 'msg' }, `Cái: ${who(v.dealer)}`),
    v.winner ? null : el('div', { class: 'bar' }, el('i', { style: `animation-duration:${FLIP_MS}ms;animation-delay:-${elapsed}ms` }))];

  const mine = v.me.cards.every((c) => c !== null);
  const status = el('div', { class: 'status' + (mine ? '' : ' me'), role: 'status' },
    mine ? `Bạn được ${v.me.score} · chờ cả bàn lật bài…` : 'Chạm từng lá để lật bài!');
  const hand = fanHand(v.me.cards.map((c, i) => pc(c, c === null ? { onclick: () => send({ type: 'flip', i }) } : { tabindex: -1 })), 66);
  const actions = el('div', { class: 'actions' },
    el('button', { class: 'btn btn-primary', disabled: mine || pending, onclick: () => send({ type: 'flipAll' }) }, 'Lật hết'));

  const left = { icon: '📖', title: 'Luật', body: RULES.map(([n, d]) => el('div', { class: 'chr' }, el('b', {}, n), el('small', {}, d))) };
  const table = roundTable({ order: v.order, me, seat, seatAttrs, center });
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)],
    ctrl: endPanel ? [endPanel] : [el('div', { class: 'row', style: 'justify-content:center' }, status), hand, actions] })] })];
}

const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

runTable({
  gameCode: 'C', minPlayers: 2, maxPlayers: 8,
  engine: {
    start: (ids, { round }) => newGame(ids, { dealer: round }),
    apply: applyAction, viewFor, forceSkip, nextTimer, onTimer,
  },
  renderTable,
  reveal: (v, nameOf) => handRows(v.left.map((p) => ({ name: nameOf(p.id) + (p.id === v.dealer ? ' (cái)' : ''),
    note: `${p.score} · ${sign(v.points[p.id])} điểm`, cards: p.hand.map((c) => pc(c, { tabindex: -1 })) }))),
  bot: botAction, scoreTitle: 'Tổng điểm',
  resultOf: (v, nameOf) => ({ title: '🎰 Lật bài!', reason: `Cái: ${nameOf(v.dealer)}`, lines: v.notes.map((n) => `${nameOf(n.id)} ${n.text}`) }),
});
