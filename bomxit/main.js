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
// Đầu mèo chibi, mỗi loại mèo thêm nét riêng
const cat = (fur) => `<path d="M14 30L12 7L30 17Z" fill="${fur}" ${K}/><path d="M50 30L52 7L34 17Z" fill="${fur}" ${K}/><path d="M17 22L17 13L24 17Z" fill="#ffd0d8"/><path d="M47 22L47 13L40 17Z" fill="#ffd0d8"/><circle cx="32" cy="35" r="21" fill="${fur}" ${K}/><ellipse cx="23" cy="34" rx="3.4" ry="4.6" fill="#2b2118"/><ellipse cx="41" cy="34" rx="3.4" ry="4.6" fill="#2b2118"/><circle cx="24.2" cy="32.4" r="1.4" fill="#fff"/><circle cx="42.2" cy="32.4" r="1.4" fill="#fff"/><path d="M29.5 40H34.5L32 43Z" fill="#e8687a"/><path d="M4 36L13 38M4 45L13 43M60 36L51 38M60 45L51 43" stroke="#3b2a17" stroke-width="2" stroke-linecap="round"/>`;
const EYES = '<ellipse cx="25" cy="37" rx="3" ry="4" fill="#fff"/><ellipse cx="37" cy="37" rx="3" ry="4" fill="#fff"/><circle cx="25.6" cy="37.8" r="1.7" fill="#111"/><circle cx="37.6" cy="37.8" r="1.7" fill="#111"/>';
const ART = {
  bom: `${scene('#ffb3a7', '#f2806f')}<path d="M37 17Q42 7 52 10" fill="none" ${K}/><path d="M52 2l2 5 5-1-3 4 4 4-6-1-1 6-3-5-5 1 3-5-3-4 5 1z" fill="#ffc933" stroke="#e8590c" stroke-width="1.6" stroke-linejoin="round"/><rect x="28" y="15" width="12" height="8" rx="2" fill="#868e96" ${K} transform="rotate(12 34 19)"/><path d="M15 30L13 13L27 21Z" fill="#343a40" ${K}/><path d="M47 30L49 15L37 21Z" fill="#343a40" ${K}/><circle cx="31" cy="39" r="19" fill="#343a40" ${K}/><path d="M6 42L15 43M6 49L15 47M56 42L47 43M56 49L47 47" stroke="#3b2a17" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="22" cy="29" rx="5" ry="3.4" fill="#fff" fill-opacity=".35"/>${EYES}<ellipse cx="31" cy="46.5" rx="3" ry="3.8" fill="#ff8787"/>`,
  keo: `${scene('#c3ecc9', '#8fd19a')}<g transform="translate(-7 4) scale(.86)">${cat('#f4f1ff')}</g><path d="M4 26Q5 8 21 8T37 26Z" fill="#51a351" ${K}/><path d="M2 26H40" stroke="#3b2a17" stroke-width="5" stroke-linecap="round"/><path d="M17 14h7v7h-7z" fill="#fff"/><path d="M20.5 14v7M17 17.5h7" stroke="#e8383d" stroke-width="2.4"/><path d="M42 60L55 38M56 60L45 38" stroke="#3b2a17" stroke-width="7.5" stroke-linecap="round"/><path d="M42 60L49 48M56 60L50 48" stroke="#e8383d" stroke-width="4.4" stroke-linecap="round"/><path d="M50 47L55 38M49 47L45 38" stroke="#dfe6ec" stroke-width="4" stroke-linecap="round"/><path d="M38 30Q46 26 50 32T62 28" fill="none" stroke="#e8590c" stroke-width="2.6" stroke-linecap="round"/>`,
  soi: `${scene('#ddd0f7', '#b9a3ea')}<g transform="translate(4 -5) scale(.86)">${cat('#8d7bd1')}</g><path d="M12 19Q32 4 52 19L48 23Q32 12 16 23Z" fill="#ffc933" ${K}/><circle cx="32" cy="12" r="3.4" fill="#e8383d" ${K}/><path d="M18 62Q20 54 32 54T46 62Z" fill="#a8713a" ${K}/><circle cx="32" cy="47" r="12.5" fill="#c4e4fb" ${K}/><circle cx="27.5" cy="42.5" r="3" fill="#fff"/><path d="M26 49l3-3 3 4 5-6" fill="none" stroke="#7048e8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 50Q14 42 20 46M52 50Q50 42 44 46" fill="none" stroke="#3b2a17" stroke-width="7" stroke-linecap="round"/><path d="M12 50Q14 42 20 46M52 50Q50 42 44 46" fill="none" stroke="#8d7bd1" stroke-width="3.6" stroke-linecap="round"/>`,
  ne: `${scene('#c4e4fb', '#8fc6ee')}<path d="M2 20H10M1 29H8M3 38H9" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M14 44Q4 40 7 28" fill="none" stroke="#3b2a17" stroke-width="7.5" stroke-linecap="round"/><path d="M14 44Q4 40 7 28" fill="none" stroke="#adb5bd" stroke-width="4" stroke-linecap="round"/><ellipse cx="28" cy="45" rx="16" ry="9" fill="#adb5bd" ${K}/><path d="M18 51L15 55M38 51L41 55" stroke="#3b2a17" stroke-width="5" stroke-linecap="round"/><g transform="translate(20 1) scale(.7)">${cat('#adb5bd')}</g><path d="M6 56H52Q58 56 60 51" fill="none" stroke="#3b2a17" stroke-width="6" stroke-linecap="round"/><path d="M6 56H52Q58 56 60 51" fill="none" stroke="#e8383d" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="60.5" r="3" fill="#ffc933" ${K}/><circle cx="46" cy="60.5" r="3" fill="#ffc933" ${K}/>`,
  chan: `${scene('#ffd9b0', '#f7b26a')}${cat('#3f4450')}<path d="M16 28L27 32M48 28L37 32" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M27 48Q32 44 37 48" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M10 62L46 47M54 62L18 47" stroke="#3b2a17" stroke-width="11" stroke-linecap="round"/><path d="M10 62L46 47M54 62L18 47" stroke="#e8383d" stroke-width="6.5" stroke-linecap="round"/>`,
  don: `${scene('#ffc9d6', '#f08aa4')}<g transform="translate(-6 3) scale(.94)">${cat('#f08c3a')}</g><path d="M8 28L20 33M42 28L30 33" stroke="#3b2a17" stroke-width="3.6" stroke-linecap="round"/><path d="M19 47H32L30 52H21Z" fill="#fff" ${K}/><path d="M34 54L42 50" stroke="#3b2a17" stroke-width="10" stroke-linecap="round"/><path d="M34 54L42 50" stroke="#f08c3a" stroke-width="5" stroke-linecap="round"/><path d="M40 45Q41 34 51 35 62 37 61 48 59 58 48 57 39 55 40 45Z" fill="#e8383d" ${K}/><path d="M42 51Q49 52 50 45" fill="none" ${K}/><ellipse cx="54" cy="41" rx="3" ry="2" fill="#fff" fill-opacity=".6"/><path d="M52 4l-6 11h6l-3 10 11-14h-6l4-7z" fill="#ffc933" ${K}/>`,
  xao: `${scene('#ffe49a', '#f3c653')}<g transform="translate(8 14) scale(.75)">${cat('#c98a4b')}</g><g ${K}><rect x="2" y="24" width="12" height="17" rx="2.5" fill="#fffaf0" transform="rotate(-24 8 32)"/><rect x="11" y="5" width="12" height="17" rx="2.5" fill="#b3202c" transform="rotate(-12 17 13)"/><rect x="28" y="1" width="12" height="17" rx="2.5" fill="#fffaf0" transform="rotate(6 34 9)"/><rect x="45" y="8" width="12" height="17" rx="2.5" fill="#b3202c" transform="rotate(24 51 16)"/><rect x="51" y="28" width="12" height="17" rx="2.5" fill="#fffaf0" transform="rotate(38 57 36)"/></g><path d="M22 57q4-3 8 0M34 57q4-3 8 0" fill="none" ${K}/>`,
  xin: `${scene('#c9edc4', '#98d490')}<g transform="translate(0 -4)">${cat('#ffe0b8')}<ellipse cx="22.5" cy="33" rx="6.6" ry="7.8" fill="#2b2118"/><ellipse cx="41.5" cy="33" rx="6.6" ry="7.8" fill="#2b2118"/><circle cx="24.5" cy="30" r="2.8" fill="#fff"/><circle cx="43.5" cy="30" r="2.8" fill="#fff"/><circle cx="20.5" cy="36.5" r="1.5" fill="#fff"/><circle cx="39.5" cy="36.5" r="1.5" fill="#fff"/></g><path d="M22 62V54Q22 48 27 48T32 54Q32 48 37 48T42 54V62Z" fill="#ffe0b8" ${K}/><path d="M32 54V62M25.5 50v3M28.5 50v3M35.5 50v3M38.5 50v3" stroke="#3b2a17" stroke-width="1.8" stroke-linecap="round"/><path d="M54 14q-8-6-4-10 3-2 4 2 1-4 4-2 4 4-4 10z" fill="#e8383d" ${K}/>`,
  meo1: `${scene('#ffe49a', '#f3c653')}${cat('#f59f45')}<path d="M3 44Q4 62 32 62T61 44Q56 40 50 45 44 38 38 45 32 38 26 45 20 38 14 45 8 40 3 44Z" fill="#6fae4a" ${K}/><path d="M4 48Q8 62 32 62T60 48Q46 54 32 54T4 48Z" fill="#ffc933" ${K}/><path d="M16 56l1 2M26 58v2M38 58v2M48 56l-1 2" stroke="#b5651d" stroke-width="2.4" stroke-linecap="round"/>`,
  meo2: `${scene('#ffc9d6', '#f08aa4')}${cat('#5fb55a')}<path d="M20 18Q17 26 13 30M32 14V21M44 18Q47 26 51 30" fill="none" stroke="#2f7a2f" stroke-width="3.4" stroke-linecap="round"/><path d="M10 48H54Q50 62 32 62T10 48Z" fill="#e8383d" ${K}/><path d="M10 48H54" stroke="#c9e6a5" stroke-width="4"/><path d="M22 54v2M32 56v2M42 54v2" stroke="#2b2118" stroke-width="2.6" stroke-linecap="round"/>`,
  meo3: `${scene('#dff0c8', '#a9cf7d')}${cat('#c69a63')}<circle cx="19" cy="25" r="2" fill="#8a5a2b"/><circle cx="46" cy="24" r="1.7" fill="#8a5a2b"/><circle cx="43" cy="52" r="1.9" fill="#8a5a2b"/><path d="M22 16l-2-6M28 13l-1-7M36 13l1-7M42 16l3-6M10 34l-6-2M54 34l6-2M12 48l-5 3M52 48l5 3M20 55l-3 5M44 55l3 5" stroke="#5c3317" stroke-width="2" stroke-linecap="round"/>`,
  meo4: `${scene('#c4e4fb', '#8fc6ee')}${cat('#f4f1ff')}${['#e8383d', '#ff922b', '#ffd43b', '#51a351', '#2b8ae6', '#7048e8'].map((f, i) => `<path d="M${23 + 3.6 * i} 46V64" stroke="${f}" stroke-width="3.8"/>`).join('')}<path d="M21 47Q32 40 43 47" fill="none" ${K}/><path d="M19 29l8 3M45 29l-8 3" ${K}/>`,
  meo5: `${scene('#dde3ea', '#b4bfcc')}${cat('#8d96a5')}<path d="M12 40Q14 63 32 63T52 40Q45 47 38 43 32 40 26 43 19 47 12 40Z" fill="#5c3317" ${K}/><path d="M28 46Q32 50 36 46" fill="none" stroke="#ff9f9f" stroke-width="2.6" stroke-linecap="round"/><path d="M22 51v6M32 53v7M42 51v6" stroke="#8a5a2b" stroke-width="2" stroke-linecap="round"/>`,
};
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
const art = (t) => { const s = document.createElement('span'); s.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">${ART[t] || ''}</svg>`; return s.firstChild; };
let sel = []; // id các lá đang chọn: chạm để xem, bấm Đánh mới đánh (ANam chốt); chạm thêm lá cùng tên thì ghép combo, lá khác tên thì đổi sang lá đó
let want = ''; // combo 3 lá: tên lá muốn lấy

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
  const asked = v.ask?.to === me; // đang bị Favor: chọn lá để đưa
  const canPlay = myTurn && !v.pending && !v.ask && !pending;
  sel = sel.filter((id) => v.me.hand.some((c) => c.id === id));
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
    pd ? el('div', { class: 'bar' }, el('i', { style: `animation-duration:${WINDOW}ms` })) : null,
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
