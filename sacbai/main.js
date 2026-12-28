import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { deckPile, dealFx } from '../shared/deal.js'; // chồng bài giữa bàn + hiệu ứng chia / bốc bài
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { start, apply, viewFor, forceSkip, COLORS } from './engine.js';
import * as engineNs from './engine.js'; // canPlay lấy kiểu namespace: engine.js bản cũ trong cache chưa có thì không vỡ trang
const canPlay = engineNs.canPlay || (() => true);
import { botAction } from './bot.js';
import { cardSvg } from './art.js?v=3';

const COLOR_NAME = { r: 'Đỏ', y: 'Vàng', g: 'Lục', b: 'Lam' };
const NAME = { '+2': 'Draw Two', '+4': 'Wild Draw Four', chan: 'Skip', dao: 'Reverse', doi: 'Wild' };

let picking = null; // lá đen đang chờ chọn màu
let sel = null; // lá đang chọn trên tay: chạm để xem, bấm Đánh mới đánh (ANam chốt)

const card = (c, attrs = {}, big = false) => {
  const e = el(attrs.onclick ? 'button' : 'span', { class: `gc${big ? ' big' : ''}`, 'aria-label': `${NAME[c.v] || c.v} ${COLOR_NAME[c.c] || 'đen'}`, ...attrs });
  e.innerHTML = cardSvg(COLORS.includes(c.c) ? c.c : 'k', c.v); // chỉ vẽ màu / lá có trong bảng hình
  return e;
};

const RULES = [
  ['Đánh bài', 'Lá cùng màu hoặc cùng số / cùng loại với lá trên cùng.'],
  ['Draw Two (+2)', 'Người kế bốc 2 lá và mất lượt.'],
  ['Wild Draw Four (+4, đen)', 'Chọn màu mới, người kế bốc 4 lá và mất lượt. Chỉ đánh được khi trên tay không còn lá nào đúng màu trên bàn.'],
  ['Skip ⛔', 'Người kế mất lượt (2 người thì bạn đi tiếp).'],
  ['Reverse ⇄', 'Vòng đánh quay ngược lại (2 người thì như Skip: bạn đi tiếp).'],
  ['Wild 🎨', 'Lá đen, đánh lúc nào cũng được, chọn màu mới.'],
  ['Bốc', 'Không đánh được thì bốc 1 lá; lá vừa bốc đánh được thì đánh luôn, không thì Qua.'],
  ['Cộng dồn (tuỳ chọn)', 'Chủ bàn bật ở phòng chờ: bị +2 thì đánh +2, bị +4 thì đánh +4 để dồn phạt cho người sau.'],
  ['UNO!', 'Còn 1 lá phải bấm UNO trước khi người kế đi; bị người khác Bắt trước thì bốc 2 lá.'],
];

function renderTable(v, { me, fresh, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
  const myTurn = v.turn === me;
  if (!myTurn || fresh) picking = null;
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const count = Object.fromEntries(v.others.map((o) => [o.id, o.count]));
  count[me] = v.me.hand.length;
  dealFx({ order: v.order, me, counts: count, deck: v.deckCount, logs: v.logs });
  const seat = (id) => [
    seatFace(avatarOf?.(id), v.order.indexOf(id), el('span', { class: 'rt-cnt', role: 'img', 'aria-label': `${count[id]} lá` }, `🂠${count[id]}`), v.unannounced === id ? el('span', { class: 'rt-flag' }, '📣') : null),
    el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
    v.unannounced === id && id !== me ? el('span', { class: 'rt-chip', style: 'background:var(--accent);color:var(--accent-text)' }, 'Chạm để BẮT!') : null,
  ];
  const seatAttrs = (id) => ({
    cls: v.turn === id ? 'turn' : '',
    onclick: v.unannounced === id && id !== me && !pending ? () => send({ type: 'bat', target: id }) : undefined,
    label: who(id),
  });
  const center = [
    el('div', { class: 'row', style: 'gap:10px;justify-content:center;align-items:center;flex-wrap:nowrap' }, deckPile(v.deckCount), card(v.top, {}, true)),
    el('div', { class: 'msg' }, `Màu: ${COLOR_NAME[v.color]}${v.others.length > 1 ? ` · ${v.dir < 0 ? '↺ ngược chiều' : '↻ thuận chiều'}` : ''}`),
    v.penalty ? el('div', { class: 'alert-big' }, `Phạt dồn +${v.penalty.n}`) : null,
  ];

  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' },
    myTurn ? (v.drew ? 'Đánh lá vừa bốc hoặc bấm Qua.' : 'Tới lượt bạn!') : `Đang chờ ${nameOf(v.turn)}…`);
  const bao = v.unannounced === me
    ? el('button', { class: 'btn btn-primary', style: 'font-size:20px', onclick: () => send({ type: 'bao' }) }, '📣 UNO!')
    : null;
  if (fresh || !v.me.hand.some((c) => c.id === sel)) sel = null;
  const picked = v.me.hand.find((c) => c.id === sel);
  const play = (c) => {
    if (c.c === 'k') { picking = c.id; rerender(); return; } // lá đen: chọn màu xong mới đánh
    sel = null;
    send({ type: 'play', card: c.id });
  };
  const hand = fanHand(v.me.hand.map((c) => card(c, {
    class: `gc${sel === c.id ? ' sel' : ''}${v.drew && c.id !== v.drawnId ? ' dim' : ''}`, 'aria-pressed': String(sel === c.id),
    onclick: () => { sel = sel === c.id ? null : c.id; picking = null; rerender(); },
  })), 58);
  const blocked = picked && v.drew && picked.id !== v.drawnId; // đã bốc thì chỉ được đánh lá vừa bốc
  const fits = picked && canPlay({ penalty: v.penalty, color: v.color, discard: [v.top] }, picked, v.me.hand); // cùng luật với engine
  const info = picked ? el('small', { class: 'muted', style: 'text-align:center' },
    `${NAME[picked.v] || 'Lá số ' + picked.v} ${COLOR_NAME[picked.c] || 'đen'}${blocked ? ' · đã bốc thì chỉ được đánh lá vừa bốc' : !fits ? (v.penalty ? ` · đang bị phạt: chỉ chặn bằng ${v.penalty.kind}` : picked.v === '+4' ? ' · còn lá đúng màu thì chưa được đánh' : ' · không hợp màu / số với lá trên bàn') : ''}`) : null;
  const swatches = picking !== null
    ? el('div', { class: 'stack' }, el('div', { class: 'status' }, 'Chọn màu:'), el('div', { class: 'swatches' }, COLORS.map((col) => el('button', {
      class: 'swatch', style: `background:var(--sw-${col})`, 'aria-label': COLOR_NAME[col],
      onclick: () => { const id = picking; picking = sel = null; send({ type: 'play', card: id, color: col }); },
    })), el('button', { class: 'btn btn-small', onclick: () => { picking = null; rerender(); } }, 'Huỷ')))
    : null;
  const actions = el('div', { class: 'actions' },
    picked ? el('button', { class: 'btn btn-primary', disabled: !myTurn || pending || blocked || !fits, onclick: () => play(picked) }, `Đánh ${NAME[picked.v] || picked.v}`) : null,
    el('button', { class: 'btn', disabled: !myTurn || v.drew || pending, onclick: () => { sel = null; send({ type: 'draw' }); } },
      v.penalty ? `Bốc phạt ${v.penalty.n}` : 'Bốc'),
    el('button', { class: 'btn', disabled: !myTurn || !v.drew || pending, onclick: () => send({ type: 'pass' }) }, 'Qua'));

  const left = { icon: '📖', title: 'Lá bài', body: RULES.map(([n, d]) => el('div', { class: 'chr' }, el('b', {}, n), el('small', {}, d))) };
  const table = roundTable({ order: v.order, me, seat, seatAttrs, center });
  // Nút UNO! và chọn màu là khung nổi (như BANG!): bàn không co lại khi chúng hiện ra
  const pops = [bao && el('div', { class: 'card-tile stack', style: 'align-items:center' }, bao), swatches && el('div', { class: 'card-tile' }, swatches)].filter(Boolean);
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, v.order, who, rerender)], ctrl: endPanel ? [endPanel] : [status, hand, info, actions].filter(Boolean), pops: endPanel ? [] : pops })] })];
}

document.documentElement.style.cssText += ';--sw-r:#e03131;--sw-y:#f2b200;--sw-g:#2f9e44;--sw-b:#1c7ed6';

// Sảnh chờ: cả bàn thấy, chủ bàn mới chỉnh được (set = null với người khác).
const setupPanel = (config, set) => el('div', { class: 'card-tile' }, el('label', { class: 'row' },
  el('input', { type: 'checkbox', checked: !!config?.stack, disabled: !set, onchange: (e) => set({ stack: e.target.checked }) }), 'Cộng dồn +2 / +4 (luật nhà Progressive Uno)'));

runTable({
  setup: { initial: { stack: false }, render: setupPanel, public: true },
  gameCode: 'S', minPlayers: 2, maxPlayers: 10,
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s) => forceSkip(s) },
  renderTable,
  reveal: (v, nameOf) => handRows((v.left || []).map((p) => ({ name: nameOf(p.id), note: p.id === v.winner ? 'thắng' : `còn ${p.hand.length} lá`, cards: p.hand.map((c) => card(c)) }))),
  bot: botAction,
  resultOf: () => ({ reason: 'đánh hết bài trước' }),
});
