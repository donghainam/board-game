import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { deckPile, dealFx } from '../shared/deal.js'; // chồng bài giữa bàn + hiệu ứng chia / bốc bài
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { start, apply, viewFor, forceSkip, nextTimer, onTimer, WINDOW } from './engine.js';
import { botAction } from './bot.js';

// Minh hoạ SVG chibi tự vẽ (viewBox 64×64), mỗi lá một màu nền riêng + ý nghĩa từng lá
const K = 'stroke="#3b2a17" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
const scene = (fill, dots) => `<rect width="64" height="64" fill="${fill}"/><circle cx="10" cy="6" r="18" fill="#fff" fill-opacity=".3"/><path d="M0 54Q16 48 32 54T64 54V64H0Z" fill="${dots}"/>`;
const EYES = '<ellipse cx="25" cy="37" rx="3" ry="4" fill="#fff"/><ellipse cx="37" cy="37" rx="3" ry="4" fill="#fff"/><circle cx="25.6" cy="37.8" r="1.7" fill="#111"/><circle cx="37.6" cy="37.8" r="1.7" fill="#111"/>';
const ART = {
  bom: `${scene('#ffb3a7', '#f2806f')}<path d="M37 17Q42 7 52 10" fill="none" ${K}/><path d="M52 2l2 5 5-1-3 4 4 4-6-1-1 6-3-5-5 1 3-5-3-4 5 1z" fill="#ffc933" stroke="#e8590c" stroke-width="1.6" stroke-linejoin="round"/><rect x="28" y="15" width="12" height="8" rx="2" fill="#868e96" ${K} transform="rotate(12 34 19)"/><circle cx="31" cy="39" r="19" fill="#343a40" ${K}/><ellipse cx="22" cy="29" rx="5" ry="3.4" fill="#fff" fill-opacity=".35"/>${EYES}<ellipse cx="31" cy="46.5" rx="3" ry="3.8" fill="#ff8787"/>`,
  keo: `${scene('#c3ecc9', '#8fd19a')}<path d="M29 34L45 6Q50 8 47 14L35 38Z" fill="#dfe6ec" ${K}/><path d="M35 34L19 6Q14 8 17 14L29 38Z" fill="#f4f7fa" ${K}/><circle cx="20" cy="47" r="8" fill="none" stroke="#3b2a17" stroke-width="9"/><circle cx="44" cy="47" r="8" fill="none" stroke="#3b2a17" stroke-width="9"/><circle cx="20" cy="47" r="8" fill="none" stroke="#e8383d" stroke-width="5"/><circle cx="44" cy="47" r="8" fill="none" stroke="#e8383d" stroke-width="5"/><circle cx="32" cy="34" r="2.6" fill="#ffc933" ${K}/>`,
  soi: `${scene('#ddd0f7', '#b9a3ea')}<path d="M43 43L55 56" stroke="#3b2a17" stroke-width="10" stroke-linecap="round"/><path d="M43 43L55 56" stroke="#a8713a" stroke-width="5.5" stroke-linecap="round"/><circle cx="29" cy="29" r="20" fill="#e7f5ff" stroke="#3b2a17" stroke-width="8"/><circle cx="29" cy="29" r="20" fill="none" stroke="#ffc933" stroke-width="3.6"/><path d="M14 29Q29 14 44 29 29 44 14 29Z" fill="#fff" ${K}/><circle cx="29" cy="29" r="7" fill="#7048e8" ${K}/><circle cx="29" cy="29" r="2.8" fill="#111"/><circle cx="31.4" cy="26.4" r="1.8" fill="#fff"/><text x="56" y="18" font-size="15" font-weight="800" text-anchor="middle" fill="#3b2a17" font-family="system-ui">×3</text>`,
  ne: `${scene('#c4e4fb', '#8fc6ee')}<path d="M4 20H16M2 30H12M5 40H15" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M28 52Q26 40 38 40 50 42 47 55L40 60 30 59Z" fill="#2b8ae6" ${K}/><path d="M30 57L22 60M44 57L52 61" stroke="#3b2a17" stroke-width="5" stroke-linecap="round"/><circle cx="39" cy="25" r="17" fill="#ffd8b5" ${K}/><path d="M22 24Q21 6 39 7 57 7 56 24 49 14 39 16 27 15 22 24Z" fill="#5c3317" ${K}/><path d="M30 27L36 29M50 27L44 29" ${K}/><ellipse cx="40" cy="35" rx="3" ry="3.6" fill="#a61e1e"/><path d="M19 12Q15 17 18 19 22 18 19 12Z" fill="#4dabf7" stroke="#1c7ed6" stroke-width="1.2"/>`,
  chan: `${scene('#ffd9b0', '#f7b26a')}<path d="M21 4H43L60 21V43L43 60H21L4 43V21Z" fill="#e8383d" ${K}/><path d="M22 8H42L56 22V42L42 56H22L8 42V22Z" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M20 38V24a3.4 3.4 0 0 1 6.8 0V17a3.4 3.4 0 0 1 6.8 0V16a3.4 3.4 0 0 1 6.8 0V22a3.2 3.2 0 0 1 6.4 0V38Q46 51 33 51 25 51 20 44L14 36Q15 31 20 35Z" fill="#ffd8b5" ${K}/><path d="M26.8 24V32M33.6 18V32M40.4 22V32" ${K}/>`,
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
