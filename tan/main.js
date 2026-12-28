import { cardArt } from '../shared/playingcard.js'; // mặt lá bài tây (SVG dùng chung)
import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { deckPile, dealFx } from '../shared/deal.js'; // chồng bài giữa bàn + hiệu ứng chia / bốc bài
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { handOrder, dragAttrs } from '../shared/handsort.js'; // kéo thả để xếp bài trên tay
import * as handsort from '../shared/handsort.js'; // nút Xếp lấy kiểu namespace: handsort.js bản cũ trong cache chưa có thì chỉ ẩn nút
const sortButton = handsort.sortButton || (() => null);
import { newGame, applyAction, forceSkip, viewFor, beats, RANKS, SUITS } from './engine.js';
import { botAction } from './bot.js';

let sel = null; // lá đang chọn: chạm để chọn (lá rút lên), bấm nút mới đánh

const pc = (c, attrs = {}) => el(attrs.onclick ? 'button' : 'span', { class: 'pc' + ((c & 3) >= 2 ? ' red' : ''), 'aria-label': RANKS[c >> 2] + ' ' + SUITS[c & 3], ...attrs },
  cardArt(RANKS[c >> 2], c & 3));

const RULES = [
  ['Chia bài', 'Mỗi người 8 lá. Lá cuối chồng bài lật ngửa: chất của nó là chất chủ. Ai cầm lá 2 chủ được đổi lấy lá đó (tự đổi).'],
  ['Tấn', 'Người tấn đánh 1 lá vào người bên cạnh (người đỡ).'],
  ['Đỡ', 'Bằng lá cùng chất lớn hơn, hoặc bằng lá chủ. Lá chủ chỉ đỡ được bằng chủ lớn hơn.'],
  ['Tấn thêm', 'Đỡ xong, ai (trừ người đỡ) cũng được tấn thêm lá cùng số với lá đã có trên bàn. Không giới hạn số lá: người đỡ hết bài mà chồng bài còn thì bốc ngay đủ 8 lá và đỡ tiếp. Mọi người bấm Xong thì hết lượt.'],
  ['Bốc', 'Không đỡ nổi thì bấm Bốc: cả bàn còn được ném thêm lá cùng số (không phải đỡ), mọi người bấm Xong thì người đỡ bốc hết bài trên bàn và mất lượt tấn.'],
  ['Bốc bù', 'Hết lượt tấn, bốc theo vòng từ người tấn cho đủ 8 lá. Đang tấn mà hết bài thì bốc ngay cho đủ 8.'],
  ['Lượt sau', 'Đỡ được: người đỡ tấn tiếp. Phải bốc: người sau người đỡ tấn.'],
  ['Thắng', 'Chồng bài hết, ai hết bài trước thắng. Người cầm bài cuối cùng thua.'],
  ['Thứ tự', '2 < 3 < … < K < A.'],
];

// Chỗ trống giữa các ghế rộng khoảng 50%, cao khoảng 42% bề ngang bàn; mỗi cặp chiếm 1,45 × 1,9 lá.
function boutSize(n) {
  const cols = n <= 6 ? Math.min(n, 3) : n <= 12 ? 4 : 5, rows = Math.ceil(n / cols);
  return `--cols:${cols};--w:min(46px, ${Math.min(11, 47 / (1.45 * cols), 40 / (1.9 * rows)).toFixed(1)}cqw)`;
}

function renderTable(v, { me, fresh, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
  if (fresh || !v.me.hand.includes(sel)) sel = null;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const count = Object.fromEntries(v.others.map((o) => [o.id, o.count]));
  count[me] = v.me.hand.length;
  dealFx({ order: v.order, me, counts: count, deck: v.deckCount, logs: v.logs });
  const out = (id) => v.outs.includes(id);
  const role = (id) => (out(id) ? (v.firstOut === id ? '🏆 hết bài trước' : 'hết bài') : id === v.att ? '⚔️ tấn' : id === v.def ? (v.taking ? '🛡️ chịu bốc' : '🛡️ đỡ') : '');

  const seat = (id) => [
    seatFace(avatarOf?.(id), v.order.indexOf(id), el('span', { class: 'rt-cnt', role: 'img', 'aria-label': `${count[id]} lá` }, `🂠${count[id]}`),
      id === v.def ? el('span', { class: 'rt-flag' }, '🛡️') : id === v.att ? el('span', { class: 'rt-flag' }, '⚔️') : null),
    el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
    el('div', { class: 'rt-sub' }, [role(id), v.waitingOn.includes(id) && 'đang nghĩ…'].filter(Boolean).join(' · ')),
  ];
  const seatAttrs = (id) => ({ cls: (v.turn === id || v.waitingOn.includes(id) ? 'turn' : '') + (out(id) ? ' out' : '') });
  const center = [
    el('div', { class: 'deck-row' },
      deckPile(v.deckCount, v.trumpCard !== null ? pc(v.trumpCard, { class: 'pc trump' + ((v.trumpCard & 3) >= 2 ? ' red' : '') }) : null), // lá chủ nằm ngang dưới chồng
      el('div', { class: 'msg' }, `Chủ ${SUITS[v.trump]}`)),
    v.bout.length ? el('div', { class: 'bout', style: boutSize(v.bout.length) }, v.bout.map((x) => el('div', { class: 'pair' }, pc(x.a), x.d !== null ? pc(x.d, { class: 'pc d' + ((x.d & 3) >= 2 ? ' red' : '') }) : null)))
      : el('div', { class: 'msg' }, `${who(v.att)} tấn ${who(v.def)}`),
  ];

  const open = v.bout.find((x) => x.d === null);
  const leading = v.turn === me && !v.bout.length;
  const defending = v.turn === me && !!open;
  const adding = v.waitingOn.includes(me);
  const ranks = new Set(v.bout.flatMap((x) => [x.a, x.d]).filter((c) => c !== null).map((c) => c >> 2));
  let statusText = leading ? 'Tới lượt bạn tấn: chọn 1 lá.' : defending ? `Đỡ lá ${RANKS[open.a >> 2]}${SUITS[open.a & 3]}, hoặc bốc.`
    : adding ? (v.taking ? `${who(v.def)} chịu bốc: ném thêm lá cùng số, hoặc bấm Xong.` : 'Tấn thêm lá cùng số, hoặc bấm Xong.')
    : v.taking && v.def === me ? 'Bạn chịu bốc, chờ mọi người ném thêm…' : out(me) ? 'Bạn đã hết bài 🎉' : v.turn ? `Đang chờ ${nameOf(v.turn)}…` : 'Đang chờ người khác tấn thêm…';
  const status = el('div', { class: 'status' + (leading || defending || adding ? ' me' : ''), role: 'status' }, statusText);

  const hand = fanHand(handOrder(v.me.hand, fresh).map((c) => pc(c, { ...dragAttrs(c, rerender),
    class: 'pc' + ((c & 3) >= 2 ? ' red' : '') + (sel === c ? ' sel' : '') + ((c & 3) === v.trump ? ' tr' : ''),
    'aria-pressed': String(sel === c),
    onclick: () => { sel = sel === c ? null : c; rerender(); },
  })), 46);

  const go = (a) => { sel = null; send(a); };
  let actions;
  if (defending) {
    const ok = sel !== null && beats(sel, open.a, v.trump);
    actions = [el('button', { class: 'btn', disabled: pending, onclick: () => go({ type: 'take' }) }, `Bốc ${v.bout.length * 2 - 1} lá`),
      el('button', { class: 'btn btn-primary', disabled: !ok || pending, onclick: () => go({ type: 'defend', card: sel }) }, 'Đỡ')];
  } else if (adding) {
    const ok = sel !== null && ranks.has(sel >> 2);
    actions = [el('button', { class: 'btn', disabled: pending, onclick: () => go({ type: 'done' }) }, 'Xong'),
      el('button', { class: 'btn btn-primary', disabled: !ok || pending, onclick: () => go({ type: 'attack', card: sel }) }, 'Tấn thêm')];
  } else {
    actions = [el('button', { class: 'btn btn-primary', disabled: !leading || sel === null || pending, onclick: () => go({ type: 'attack', card: sel }) }, 'Tấn')];
  }
  const hint = sel !== null && defending && !beats(sel, open.a, v.trump) ? 'Lá này không đỡ được: cần cùng chất lớn hơn, hoặc lá chủ.'
    : sel !== null && adding && !ranks.has(sel >> 2) ? 'Chỉ tấn thêm lá cùng số với lá trên bàn.' : null;

  const left = { icon: '📖', title: 'Luật', body: RULES.map(([n, d]) => el('div', { class: 'chr' }, el('b', {}, n), el('small', {}, d))) };
  const table = roundTable({ order: v.order, me, seat, seatAttrs, center });
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)],
    ctrl: endPanel ? [endPanel] : [el('div', { class: 'row', style: 'justify-content:center;flex-wrap:nowrap' }, status, sortButton(v.me.hand, rerender, { trump: v.trump })), hand, hint && el('small', { class: 'muted', style: 'text-align:center' }, hint), el('div', { class: 'actions' }, actions)].filter(Boolean) })] })];
}

runTable({
  gameCode: 'D', minPlayers: 2, maxPlayers: 6,
  engine: {
    start: (ids, { lastWinner }) => newGame(ids, { leader: lastWinner }),
    apply: applyAction, viewFor, forceSkip,
  },
  renderTable,
  reveal: (v, nameOf) => handRows((v.left || []).map((p) => ({ name: nameOf(p.id), note: p.id === v.winner ? 'hết bài trước: thắng' : p.id === v.loser ? 'cầm bài cuối: thua' : v.outs.includes(p.id) ? 'hết bài' : `còn ${p.hand.length} lá`, cards: p.hand.map((c) => pc(c)) }))),
  bot: botAction,
  resultOf: (v, nameOf) => ({ reason: 'hết bài trước', lines: v.loser ? [`${nameOf(v.loser)} cầm bài cuối cùng: thua`] : [] }),
});
