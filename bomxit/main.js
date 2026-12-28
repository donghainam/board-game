import { el } from '../shared/lobby.js';
import { runTable } from '../shared/table.js';
import { deckPile, dealFx } from '../shared/deal.js'; // chồng bài giữa bàn + hiệu ứng chia / bốc bài
import { handRows } from '../shared/endview.js'; // hết ván: khung lộ bài mọi người
import { roundTable, sideLayout, fitTable, fanHand, logOverlay, seatFace } from '../shared/roundtable.js';
import { start, apply, viewFor, forceSkip, nextTimer, onTimer, WINDOW } from './engine.js';
import { botAction } from './bot.js';

const NAME = { soi: 'See the Future', ne: 'Skip', don: 'Attack', xao: 'Shuffle', xin: 'Favor', chan: 'Nope', keo: 'Defuse', bom: 'Exploding Kitten',
  meo1: 'Tacocat', meo2: 'Cattermelon', meo3: 'Hairy Potato Cat', meo4: 'Rainbow-Ralphing Cat', meo5: 'Beard Cat' };
const CAT = 'Lá mèo, một mình không có tác dụng. Đánh 2 hoặc 3 lá giống nhau để lấy bài người khác.';
const MEAN = {
  bom: 'Bốc trúng: có Defuse thì gỡ, không có thì nổ và bị loại.',
  keo: 'Tự động dùng khi bốc trúng Exploding Kitten, rồi bạn bí mật chọn chỗ đặt bom lại vào chồng. Mỗi người có sẵn 1 lá.',
  soi: 'Xem riêng 3 lá trên cùng của chồng bài.',
  ne: 'Kết thúc lượt mà không phải bốc. Đang bị Attack thì chỉ bớt 1 lượt.',
  don: 'Hết lượt mà không phải bốc; người kế phải đi 2 lượt. Đang bị Attack mà đánh tiếp thì cộng cả các lượt mình chưa đi.',
  xao: 'Trộn lại chồng bài. Kết quả See the Future trước đó không còn đúng.',
  xin: 'Chọn 1 người: họ tự chọn 1 lá trên tay để đưa bạn.',
  meo1: CAT, meo2: CAT, meo3: CAT, meo4: CAT, meo5: CAT,
  chan: 'Huỷ lá vừa được đánh, trừ Defuse và Exploding Kitten (ai cũng đánh được, trong 3 giây). Nope chồng Nope thì phục hồi.',
};
const PIC_V = 1; // tăng khi xuất lại hình; nguồn vẽ ở ve.js
const art = (t) => { const s = document.createElement('span'); s.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${Object.hasOwn(NAME, t) ? `<image href="hinh/${t}.webp?v=${PIC_V}" width="64" height="64"/>` : ''}</svg>`; return s.firstChild; };
let sel = []; // id các lá đang chọn: chạm để xem, bấm Đánh mới đánh (ANam chốt); chạm thêm lá cùng tên thì ghép combo, lá khác tên thì đổi sang lá đó
let want = ''; // combo 3 lá: tên lá muốn lấy

const ac = (t, attrs = {}) => el(attrs.onclick ? 'button' : 'div', {
  class: 'ac' + (t ? '' : ' back') + (attrs.big ? ' big' : '') + (attrs.sel ? ' sel' : ''), 'aria-pressed': attrs.onclick ? String(!!attrs.sel) : null, onclick: attrs.onclick, title: MEAN[t] || '', 'aria-label': NAME[t] || 'Lá úp',
}, t ? [art(t), el('span', { class: 't' }, NAME[t])] : []);

function renderTable(v, { me, fresh, nameOf, avatarOf, online, send, pending, hostNow, rerender, endPanel }) {
  const who = (id) => (id === me ? 'Bạn' : nameOf(id));
  const myTurn = v.turn === me && v.me.alive;
  const P = Object.fromEntries(v.players.map((p) => [p.id, p]));
  dealFx({ order: v.players.map((p) => p.id), me, counts: Object.fromEntries(v.players.map((p) => [p.id, p.count])), deck: v.deckCount, logs: v.logs });

  const seat = (id) => {
    const p = P[id];
    return [
      seatFace(avatarOf?.(id), v.players.indexOf(p), el('span', { class: 'rt-cnt', role: 'img', 'aria-label': `${p.count} lá` }, `🂠${p.count}`), p.alive ? null : el('span', { class: 'rt-flag' }, '💥')),
      el('div', { class: 'rt-nm' }, el('span', { class: 'dot' + (online(id) ? ' on' : '') }), ' ', who(id)),
      el('div', { class: 'rt-sub' }, p.alive ? '' : 'đã nổ'),
    ];
  };
  const asked = v.ask?.to === me; // đang bị Favor: chọn lá để đưa
  const canPlay = myTurn && !v.pending && !v.ask && !pending;
  sel = fresh ? [] : sel.filter((id) => v.me.hand.some((c) => c.id === id));
  const picked = v.me.hand.find((c) => c.id === sel[0]);
  const combo = sel.length > 1; // 2–3 lá cùng tên
  const aiming = canPlay && !v.place && (combo ? sel.length === 2 || !!want : picked?.t === 'xin');
  const tap = (c) => {
    if (sel.includes(c.id)) sel = sel.filter((x) => x !== c.id);
    else sel = !asked && picked?.t === c.t && sel.length < 3 ? [...sel, c.id] : [c.id];
    want = '';
    rerender();
  };
  const seatAttrs = (id) => {
    const ok = aiming && id !== me && P[id].alive && P[id].count > 0;
    return {
      cls: [v.turn === id ? 'turn' : '', P[id].alive ? '' : 'dead', ok ? 'pick' : ''].join(' '), label: who(id),
      onclick: ok ? () => { const cards = sel; sel = []; send(cards.length > 1 ? { type: 'combo', cards, target: id, ...(cards.length === 3 ? { want } : {}) } : { type: 'play', card: cards[0], target: id }); } : undefined,
    };
  };

  const pd = v.pending;
  const center = [
    el('div', { class: 'row', style: 'gap:10px;justify-content:center;align-items:flex-end' },
      deckPile(v.deckCount), pd ? ac(pd.card.t, { big: true }) : null),
    el('div', { class: 'msg' }, pd
      ? `${who(pd.by)} đánh ${pd.n > 1 ? `${pd.n} lá ` : ''}${NAME[pd.card.t]}${pd.want ? ` đòi ${NAME[pd.want]}` : ''}${pd.target ? ` vào ${who(pd.target)}` : ''}${pd.chans ? ` · bị Nope ×${pd.chans} (${pd.chans % 2 ? 'đang bị huỷ' : 'vẫn có tác dụng'})` : ''}`
      : `Chồng bài: ${v.deckCount} lá`),
    pd ? el('div', { class: 'bar' }, el('i', { style: `animation-duration:${WINDOW}ms;animation-delay:-${Math.max(0, WINDOW - (v.busyUntil - hostNow()))}ms` })) : null,
    v.log ? el('div', { class: 'msg' }, v.log.kind === 'go-bom' ? `✂️ ${who(v.log.id)} gỡ bom!` : `💥 ${who(v.log.id)} nổ bom!`) : null,
    // See the Future: 3 lá trên cùng hiện ngay giữa bàn cạnh chồng bài (chỉ máy mình thấy); không làm khung nổi để khỏi che nút Bốc trên điện thoại
    v.peek ? el('div', { class: 'msg' }, '👀 3 lá trên cùng (trái là lá sẽ bốc trước)') : null,
    v.peek ? el('div', { class: 'row peek', style: 'gap:4px;justify-content:center' }, v.peek.map((c) => ac(c.t))) : null,
  ];

  const myChan = v.me.hand.find((c) => c.t === 'chan');
  const chanBtn = pd && v.me.alive
    ? el('button', { class: 'btn btn-primary', disabled: !myChan || pending, onclick: () => send({ type: 'chan', card: myChan.id }) }, myChan ? '✋ Nope!' : 'Không có lá Nope')
    : null;

  let statusText;
  if (!v.me.alive) statusText = 'Bạn đã nổ 💥 – ngồi xem tiếp nhé.';
  else if (asked) statusText = `${who(v.ask.from)} xin bạn 1 lá: chọn lá để đưa.`;
  else if (v.ask) statusText = `Đang chờ ${nameOf(v.ask.to)} chọn lá để đưa…`;
  else if (v.place === me) statusText = 'Gỡ được rồi! Đặt Exploding Kitten vào đâu? (không ai biết)';
  else if (v.place) statusText = `Đang chờ ${nameOf(v.place)} đặt lại Exploding Kitten…`;
  else if (aiming) statusText = combo ? `Chạm vào người để lấy ${sel.length === 3 ? NAME[want] : '1 lá ngẫu nhiên'}.` : `Chạm vào người để ${NAME[picked.t]}.`;
  else if (canPlay && sel.length === 3) statusText = 'Chọn tên lá muốn lấy.';
  else if (myTurn) statusText = pd ? 'Chờ 3 giây…' : v.turns > 1 ? `Bạn bị Attack: còn phải đi ${v.turns} lượt.` : 'Tới lượt bạn! Đánh lá hoặc bốc để hết lượt.';
  else statusText = `Đang chờ ${nameOf(v.turn)}…`;

  const hand = fanHand(v.me.hand.map((c) => ac(c.t, { sel: sel.includes(c.id), onclick: () => tap(c) })), 66);
  const playable = !combo && picked && ['soi', 'ne', 'don', 'xao'].includes(picked.t) && canPlay;
  const twins = picked && v.me.hand.filter((c) => c.t === picked.t).length; // có lá cùng tên thì nhắc ghép combo
  const hint = !picked ? '' : playable ? `Đánh ${NAME[picked.t]}` : aiming ? 'Chạm vào người' : !canPlay ? 'Chưa đánh được' : combo ? 'Chọn lá muốn lấy'
    : twins > 1 ? 'Chạm thêm lá giống nó' : picked.t === 'chan' ? 'Nope chỉ đánh khi có người vừa đánh lá' : `${NAME[picked.t]} không đánh lẻ được`;
  const wantBox = canPlay && sel.length === 3 ? el('select', { class: 'input', 'aria-label': 'Lá muốn lấy', onchange: (e) => { want = e.target.value; rerender(); } },
    el('option', { value: '' }, '— lá muốn lấy —'), Object.keys(NAME).filter((t) => t !== 'bom').map((t) => el('option', { value: t, selected: want === t }, NAME[t]))) : null;
  const spots = [['Trên cùng', 0], ['Thứ 2', 1], ['Thứ 3', 2], ['Giữa chồng', Math.floor(v.deckCount / 2)], ['Dưới cùng', v.deckCount], ['Ngẫu nhiên', Math.floor(Math.random() * (v.deckCount + 1))]]
    .filter(([, pos], k) => pos <= v.deckCount && (k < 3 || k > 4 || v.deckCount > 2));
  const actions = asked ? el('div', { class: 'actions' },
    el('button', { class: 'btn btn-primary', disabled: !picked || pending, onclick: () => { const card = sel[0]; sel = []; send({ type: 'give', card }); } }, picked ? `Đưa ${NAME[picked.t]}` : 'Chọn 1 lá để đưa'))
    : v.place === me ? el('div', { class: 'actions' }, spots.map(([label, pos]) => el('button', { class: 'btn', disabled: pending, onclick: () => send({ type: 'place', pos }) }, label)))
      : el('div', { class: 'actions' },
        picked ? el('button', { class: 'btn btn-primary', disabled: !playable, onclick: () => { const card = sel[0]; sel = []; send({ type: 'play', card }); } }, hint) : null,
        el('button', { class: 'btn' + (picked ? '' : ' btn-primary'), disabled: !canPlay || !!v.place, onclick: () => { sel = []; send({ type: 'draw' }); } }, 'Bốc 1 lá'));
  const info = picked ? el('small', { class: 'muted', style: 'text-align:center' }, combo ? `${sel.length} lá giống nhau: ${sel.length === 2 ? 'lấy ngẫu nhiên 1 lá của người bạn chọn.' : 'gọi tên 1 lá, người bạn chọn có thì phải đưa.'}` : `${NAME[picked.t]}: ${MEAN[picked.t]}${twins > 1 && !picked.t.startsWith('meo') ? ' Có 2–3 lá giống nhau thì ghép được combo.' : ''}`) : null;

  const left = { icon: '📖', title: 'Lá bài', body: [el('div', { class: 'chr' }, el('b', {}, 'Combo'), el('small', {}, '2 lá cùng tên (lá nào cũng được): lấy ngẫu nhiên 1 lá của một người. 3 lá cùng tên: gọi tên 1 lá, người đó có thì phải đưa. Combo cũng bị Nope được.')), ...Object.keys(NAME).map((t) => el('div', { class: 'gl' }, art(t), el('div', {}, el('b', {}, NAME[t]), el('small', {}, MEAN[t]))))] };
  const ids = v.players.map((p) => p.id);
  const table = roundTable({ order: ids, me, seat, seatAttrs, center });
  // Nút Nope (3 giây) là khung nổi (như BANG!): bàn không co lại khi nó hiện ra; lúc đó chưa được bốc nên che nút Bốc không sao
  const pops = [chanBtn && el('div', { class: 'card-tile stack', style: 'align-items:center;border-color:var(--danger)' }, chanBtn)].filter(Boolean);
  const status = el('div', { class: 'status' + (myTurn ? ' me' : ''), role: 'status' }, statusText);
  return [sideLayout({ left, main: [fitTable({ table, over: [logOverlay(v.logs, ids, who, rerender)], ctrl: endPanel ? [endPanel] : [status, hand, wantBox || info, actions].filter(Boolean), pops: endPanel ? [] : pops })] })];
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
