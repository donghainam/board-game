import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { deckPile, dealFx } from '../shared/deal.js'; // chồng bài giữa bàn + hiệu ứng chia / bốc bài
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { start, apply, viewFor, forceSkip, nextTimer, onTimer, WINDOW } from './engine.js';
import { botAction } from './bot.js';

// Minh hoạ SVG tự vẽ (viewBox 64×64) + ý nghĩa từng lá
const K = 'stroke="#3b2a17" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"';
const ART = {
  bom: `<circle cx="28" cy="38" r="18" fill="#2b2b2b" ${K}/><rect x="34" y="14" width="10" height="8" rx="2" fill="#555" ${K} transform="rotate(35 39 18)"/><path d="M44 12c4-4 8-2 10-6" fill="none" ${K}/><path d="M54 6l3-3M54 6l4 1M54 6l-1-4" stroke="#f08c00" stroke-width="2.5" stroke-linecap="round"/><circle cx="21" cy="31" r="4" fill="#fff" opacity=".35"/>`,
  keo: `<circle cx="18" cy="46" r="7" fill="#e03131" ${K}/><circle cx="34" cy="50" r="7" fill="#e03131" ${K}/><path d="M23 41L50 12M29 44L54 22" fill="none" ${K}/><path d="M46 8l8 8" stroke="#2f9e44" stroke-width="4" stroke-linecap="round"/>`,
  soi: `<path d="M6 32c8-12 18-18 26-18s18 6 26 18c-8 12-18 18-26 18S14 44 6 32z" fill="#fff" ${K}/><circle cx="32" cy="32" r="9" fill="#7048e8" ${K}/><circle cx="32" cy="32" r="3" fill="#3b2a17"/><text x="44" y="58" font-size="14" font-weight="800" fill="#3b2a17" font-family="system-ui">×3</text>`,
  ne: `<circle cx="38" cy="12" r="6" fill="#f2d6b3" ${K}/><path d="M36 20l-6 14 10 6 2 16M30 34l-12 4M36 24l12 6M30 34l-6 20" fill="none" ${K}/><path d="M6 20h12M4 28h10M8 36h8" stroke="#1c7ed6" stroke-width="2.5" stroke-linecap="round"/>`,
  chan: `<path d="M20 56V28a4 4 0 0 1 8 0V14a4 4 0 0 1 8 0v14-10a4 4 0 0 1 8 0v12-6a4 4 0 0 1 8 0v20c0 8-6 12-14 12h-6c-6 0-12-4-12-6z" fill="#ffd8a8" ${K}/><circle cx="32" cy="32" r="28" fill="none" stroke="#e8590c" stroke-width="3" opacity=".7"/>`,
};
const NAME = { soi: 'Soi', ne: 'Né', chan: 'Chặn', keo: 'Kéo', bom: 'Bom' };
const MEAN = {
  bom: 'Bốc trúng: có Kéo thì gỡ (bom được xáo lại vào chồng), không có thì nổ – bị loại.',
  keo: 'Tự động dùng khi bốc trúng Bom. Mỗi người có sẵn 1 lá, trong chồng còn 1 lá.',
  soi: 'Xem riêng 3 lá trên cùng của chồng bài.',
  ne: 'Kết thúc lượt mà không phải bốc.',
  chan: 'Huỷ lá Soi/Né vừa được đánh (ai cũng đánh được, trong 3 giây). Chặn chồng Chặn thì phục hồi.',
};
const art = (t) => { const s = document.createElement('span'); s.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${ART[t] || ''}</svg>`; return s.firstChild; };
let sel = null; // lá đang chọn trên tay: chạm để xem, bấm Đánh mới đánh (ANam chốt)

const ac = (t, attrs = {}) => el(attrs.onclick ? 'button' : 'div', {
  class: 'ac' + (t ? '' : ' back') + (attrs.big ? ' big' : '') + (attrs.sel ? ' sel' : ''), 'aria-pressed': attrs.onclick ? String(!!attrs.sel) : null, onclick: attrs.onclick, title: MEAN[t] || '', 'aria-label': NAME[t] || 'Lá úp',
}, t ? [art(t), el('span', { class: 't' }, NAME[t])] : []);

function renderTable(v, { me, nameOf, avatarOf, online, send, pending, rerender, endPanel }) {
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const myTurn = v.turn === me && v.me.alive;
  const P = Object.fromEntries(v.players.map((p) => [p.id, p]));
  dealFx({ order: v.players.map((p) => p.id), me, counts: Object.fromEntries(v.players.map((p) => [p.id, p.count])), deck: v.deckCount, logs: v.logs });

  const seat = (id) => {
    const p = P[id];
    return [
      seatFace(avatarOf?.(id), v.players.indexOf(p), el('span', { class: 'rt-cnt' }, `🂠${p.count}`), p.alive ? null : el('span', { class: 'rt-flag' }, '💥')),
      el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
      el('div', { class: 'rt-sub' }, p.alive ? `${p.count} lá` : 'đã nổ'),
    ];
  };
  const seatAttrs = (id) => ({ cls: [v.turn === id ? 'turn' : '', P[id].alive ? '' : 'dead'].join(' ') });

  const pd = v.pending;
  const center = [
    el('div', { class: 'row', style: 'gap:10px;justify-content:center;align-items:flex-end' },
      deckPile(v.deckCount), pd ? ac(pd.card.t, { big: true }) : null),
    el('div', { class: 'msg' }, pd
      ? `${who(pd.by)} đánh ${NAME[pd.card.t]}${pd.chans ? ` · bị Chặn ×${pd.chans} (${pd.chans % 2 ? 'đang bị huỷ' : 'vẫn có tác dụng'})` : ''}`
      : `Chồng bài: ${v.deckCount} lá`),
    pd ? el('div', { class: 'bar' }, el('i', { style: `animation-duration:${WINDOW}ms` })) : null,
    v.log ? el('div', { class: 'msg' }, v.log.kind === 'go-bom' ? `✂️ ${who(v.log.id)} gỡ bom!` : `💥 ${who(v.log.id)} nổ bom!`) : null,
    // Soi: 3 lá trên cùng hiện ngay giữa bàn cạnh chồng bài (chỉ máy mình thấy); không làm khung nổi để khỏi che nút Bốc trên điện thoại
    v.peek ? el('div', { class: 'msg' }, '👀 3 lá trên cùng (trái là lá sẽ bốc trước)') : null,
    v.peek ? el('div', { class: 'row peek', style: 'gap:4px;justify-content:center' }, v.peek.map((c) => ac(c.t))) : null,
  ];

  const myChan = v.me.hand.find((c) => c.t === 'chan');
  const chanBtn = pd && v.me.alive
    ? el('button', { class: 'btn btn-primary', disabled: !myChan || pending, onclick: () => send({ type: 'chan', card: myChan.id }) }, myChan ? '✋ Chặn!' : 'Không có lá Chặn')
    : null;

  let statusText;
  if (!v.me.alive) statusText = 'Bạn đã nổ 💥 – ngồi xem tiếp nhé.';
  else if (myTurn) statusText = pd ? 'Chờ 3 giây…' : 'Tới lượt bạn! Đánh lá hoặc bốc để hết lượt.';
  else statusText = `Đang chờ ${nameOf(v.turn)}…`;

  const canPlay = myTurn && !pd && !pending;
  if (!v.me.hand.some((c) => c.id === sel)) sel = null;
  const picked = v.me.hand.find((c) => c.id === sel);
  const hand = fanHand(v.me.hand.map((c) => ac(c.t, { sel: c.id === sel, onclick: () => { sel = sel === c.id ? null : c.id; rerender(); } })), 66);
  const playable = picked && (picked.t === 'soi' || picked.t === 'ne') && canPlay;
  const actions = el('div', { class: 'actions' },
    picked ? el('button', { class: 'btn btn-primary', disabled: !playable, onclick: () => { const id = sel; sel = null; send({ type: 'play', card: id }); } },
      playable ? `Đánh ${NAME[picked.t]}` : picked.t === 'chan' ? 'Chặn chỉ đánh khi có người vừa đánh Soi / Né' : `${NAME[picked.t]} không đánh ra được`) : null,
    el('button', { class: 'btn' + (picked ? '' : ' btn-primary'), disabled: !canPlay, onclick: () => { sel = null; send({ type: 'draw' }); } }, 'Bốc 1 lá'));
  const info = picked ? el('small', { class: 'muted', style: 'text-align:center' }, `${NAME[picked.t]}: ${MEAN[picked.t]}`) : null;

  const left = { icon: '📖', title: 'Lá bài', body: Object.keys(NAME).map((t) => el('div', { class: 'gl' }, art(t), el('div', {}, el('b', {}, NAME[t]), el('small', {}, MEAN[t])))) };
  const ids = v.players.map((p) => p.id);
  const table = roundTable({ order: ids, me, seat, seatAttrs, center });
  // Nút Chặn (3 giây) là khung nổi (như Loạn Đả): bàn không co lại khi nó hiện ra; lúc đó chưa được bốc nên che nút Bốc không sao
  const pops = [chanBtn && el('div', { class: 'card-tile stack', style: 'align-items:center;border-color:var(--danger)' }, chanBtn)].filter(Boolean);
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, ids, who, rerender)], ctrl: endPanel ? [endPanel] : [status, hand, info, actions].filter(Boolean), pops: endPanel ? [] : pops })] })];
}

runTable({
  gameCode: 'B', minPlayers: 2, maxPlayers: 5,
  engine: { start, apply: (s, id, a) => apply(s, id, a), viewFor, forceSkip: (s) => forceSkip(s), nextTimer, onTimer },
  renderTable,
  soundOf: (p, v) => (v.players.filter((x) => x.alive).length < p.players.filter((x) => x.alive).length ? 'boom' : JSON.stringify(p.logs) === JSON.stringify(v.logs) ? null : 'card'),
  reveal: (v, nameOf) => handRows((v.left || []).map((p) => ({ name: nameOf(p.id), note: p.id === v.winner ? 'còn sống: thắng' : v.players.find((x) => x.id === p.id)?.alive ? `còn ${p.hand.length} lá` : 'đã nổ', cards: p.hand.map((c) => ac(c.t)) }))),
  bot: botAction,
  resultOf: () => ({ reason: 'người cuối cùng còn sống' }),
});
